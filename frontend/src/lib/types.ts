export type Shipment = {
  id: string
  reference: string | null
  status: 'PENDING' | 'NEEDS_REVIEW' | 'APPROVED' | 'REJECTED'
  createdAt: string
  documents: number
  processing: number
  openFindings: number
}