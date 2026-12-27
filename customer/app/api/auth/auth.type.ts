type Account = {
  name: string
  role: 'admin' | 'customer'
}

type Session = {
  id: string
  role: Account['role']
}

export type { Account, Session }
