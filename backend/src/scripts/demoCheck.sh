#!/bin/bash
# Checks what a visitor without the key can see, against one with the key.
cd "$(dirname "$0")/../../.."
KEY=$(grep '^API_KEY=' .env | cut -d= -f2- | tr -d '\r')
API=localhost:5902

echo "1 anonymous, shipment list (expect only DEMO-A, B, C):"
curl -s $API/shipments | grep -o '"reference":[^,]*'

echo "2 with key, shipment list (expect demos plus older ones):"
curl -s -H "x-api-key: $KEY" $API/shipments | grep -o '"reference":[^,]*'

echo "3 anonymous, old non-demo shipment (expect 404):"
curl -s -o /dev/null -w "%{http_code}\n" $API/shipments/1749e4a5-c175-4d18-bfe1-a03d8d246ee0

echo "4 with key, same old shipment (expect 200):"
curl -s -o /dev/null -w "%{http_code}\n" -H "x-api-key: $KEY" $API/shipments/1749e4a5-c175-4d18-bfe1-a03d8d246ee0

echo "5 anonymous, DEMO-B (expect 200):"
curl -s -o /dev/null -w "%{http_code}\n" $API/shipments/3f6a0c8b-5924-402b-9918-e86fbf01538b

echo "6 anonymous, documents in the list (expect 9):"
curl -s $API/documents | grep -o '"filename"' | wc -l