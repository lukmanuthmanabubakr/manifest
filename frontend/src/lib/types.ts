export type Shipment = {
  id: string;
  reference: string | null;
  status: "PENDING" | "NEEDS_REVIEW" | "APPROVED" | "REJECTED";
  createdAt: string;
  documents: number;
  processing: number;
  openFindings: number;
  containerNumber?: string | null;
};

export type Field = {
  id: string;
  name: string;
  value: string | null;
  confidence: number | null;
};

export type DocumentDetail = {
  id: string;
  filename: string;
  type: string;
  status: string;
  fields: Field[];
};

export type Finding = {
  id: string;
  type: string;
  severity: string;
  status: string;
  expected: string | null;
  found: string | null;
  explanation: string | null;
  fields: { id: string; name: string; documentId: string }[];
};

export type ShipmentDetail = {
  id: string;
  reference: string | null;
  status: Shipment["status"];
  createdAt: string;
  documents: DocumentDetail[];
  discrepancies: Finding[];
  checkedAt: string | null;
};
