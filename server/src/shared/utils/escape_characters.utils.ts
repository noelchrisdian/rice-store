const escape = (data: string) => {
  return data.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export { escape }
