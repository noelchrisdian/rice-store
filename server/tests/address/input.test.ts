import { describe, expect, it } from 'vitest'

import { AddressModel as Addresses } from '../../src/api/address/address.model.ts'
import { BODY, PATH } from './support.ts'
import { CreateAddress, CreateUser } from '../support/data.ts'
import { Request } from '../support/request.ts'

describe.each(['POST', 'PATCH'])('%s /customers/addresses input', (method) => {
  const Send = async (body: unknown) => {
    const user = await CreateUser()
    const address = await CreateAddress(user, { default: true })
    const before = await Addresses.find().lean()
    const path = method === 'POST' ? PATH : `${PATH}/${address._id}`
    const reply = await Request(method, path, { user, body })
    const saved = await Addresses.findOne(method === 'POST' ? { _id: { $ne: address._id } } : {})
    return { ...reply, before, saved }
  }

  it.each([
    ['the shortest texts', { label: 'a', recipientName: 'a', fullAddress: 'abcde', notes: '' }],
    [
      'the longest texts',
      {
        label: 'a'.repeat(50),
        recipientName: 'a'.repeat(255),
        fullAddress: 'a'.repeat(255),
        notes: 'a'.repeat(255)
      }
    ]
  ])('accepts %s', async (_name, fields) => {
    const { status, saved } = await Send({ ...BODY, ...fields })

    expect(status).toBe(method === 'POST' ? 201 : 200)
    expect(saved).toMatchObject(fields)
  })

  it('accepts coordinates as numeric text', async () => {
    const { status, saved } = await Send({ ...BODY, latitude: '-7.5', longitude: '110.2' })

    expect(status).toBe(method === 'POST' ? 201 : 200)
    expect(saved).toMatchObject({ latitude: -7.5, longitude: 110.2 })
  })

  it('accepts a body without notes', async () => {
    const { status } = await Send({ ...BODY, notes: undefined })

    expect(status).toBe(method === 'POST' ? 201 : 200)
  })

  it('trims texts before the length check', async () => {
    const { status, saved } = await Send({
      ...BODY,
      label: `  ${'a'.repeat(50)}  `,
      recipientName: '  Siti  ',
      fullAddress: '  Jalan Melati 2  ',
      notes: '  Lantai 2  '
    })

    expect(status).toBe(method === 'POST' ? 201 : 200)
    expect(saved).toMatchObject({
      label: 'a'.repeat(50),
      recipientName: 'Siti',
      fullAddress: 'Jalan Melati 2',
      notes: 'Lantai 2'
    })
  })

  it.each([
    ['latitude', -90],
    ['latitude', 90],
    ['longitude', -180],
    ['longitude', 180]
  ])('treats %s %d as a valid coordinate', async (field, value) => {
    const { body } = await Send({ ...BODY, [field]: value })

    expect(body.message).toBe('ADDRESS OUTSIDE DELIVERY AREA')
  })

  it.each([
    ['a missing label', { label: undefined }],
    ['an empty label', { label: '' }],
    ['a label of spaces', { label: '   ' }],
    ['a label of 51 characters', { label: 'a'.repeat(51) }],
    ['a label that is a number', { label: 1 }],
    ['a missing recipient name', { recipientName: undefined }],
    ['an empty recipient name', { recipientName: '' }],
    ['a recipient name of 256 characters', { recipientName: 'a'.repeat(256) }],
    ['a missing phone number', { phoneNumber: undefined }],
    ['a local phone number', { phoneNumber: '081234567890' }],
    ['a phone number of 16 digits', { phoneNumber: '+6281234567890123' }],
    ['a phone number with spaces', { phoneNumber: '+62 812 3456 7890' }],
    ['a padded phone number', { phoneNumber: ' +6281234567890 ' }],
    ['a missing full address', { fullAddress: undefined }],
    ['a full address of 4 characters', { fullAddress: '  abcd  ' }],
    ['a full address of 256 characters', { fullAddress: 'a'.repeat(256) }],
    ['notes of 256 characters', { notes: 'a'.repeat(256) }],
    ['notes that are null', { notes: null }],
    ['a latitude below -90', { latitude: -90.1 }],
    ['a latitude above 90', { latitude: 90.1 }],
    ['a longitude below -180', { longitude: -180.1 }],
    ['a longitude above 180', { longitude: 180.1 }],
    ...['latitude', 'longitude'].flatMap((field) =>
      [undefined, '', '  ', null, true, false, 'abc', '7abc'].map(
        (value): [string, object] => [`${field} ${JSON.stringify(value)}`, { [field]: value }]
      )
    ),
    ['an unknown field', { city: 'Magelang' }],
    ['a user field', { user: '000000000000000000000000' }],
    ['a default field', { default: true }]
  ])('rejects %s', async (_name, fields) => {
    const { status, body, before } = await Send({ ...BODY, ...fields })

    expect(status).toBe(400)
    expect(body).toEqual({
      data: null,
      code: 400,
      message: 'INVALID DATA TYPE',
      errors: expect.arrayContaining([expect.any(String)])
    })
    expect(await Addresses.find().lean()).toEqual(before)
  })

  it('rejects a request without a body', async () => {
    const { status, body, before } = await Send(undefined)

    expect(status).toBe(400)
    expect(body.message).toBe('INVALID DATA TYPE')
    expect(await Addresses.find().lean()).toEqual(before)
  })
})
