import { QueryClient } from '@tanstack/react-query'

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000 } } })
queryClient.setQueryDefaults(['checkout'], { gcTime: Infinity })

export { queryClient }
