# File Upload and Payment Linking Feature

## Overview
This document describes the implementation of invoice attachment storage using PostgreSQL arrays and the linking of payments to invoices.

## Database Schema Changes

### Invoice Model
- Added `attachments String[] @default([])` field to store file data in base64 format with filename prefix
- Format: `"filename.ext::data:image/png;base64,iVBORw0KGgo..."`

### Payment Models (CashPayment & OfficialPayment)
- Added `invoiceId String?` field to link payments to their corresponding invoices
- This creates a relationship between payments and the invoices they're associated with

## Backend Changes

### 1. Schema Updates (`backend/src/schemas/paymentSchemas.ts`)
- Added `invoiceId: z.string().uuid().optional()` to both `cashPaymentSchema` and `officialPaymentSchema`
- Allows payment creation/update to include invoice reference

### 2. Invoice Routes (`backend/src/routes/invoices.ts`)

#### POST /invoices (Create)
```typescript
const attachments = req.body.attachments || [];
const invoice = await prisma.invoice.create({
  data: {
    // ... other fields
    attachments: attachments,
    // ...
  }
});
```

#### PUT /invoices/:id (Update)
```typescript
const attachments = req.body.attachments !== undefined 
  ? req.body.attachments 
  : existing?.attachments || [];
const invoice = await prisma.invoice.update({
  data: {
    // ... other fields
    attachments: attachments,
    // ...
  }
});
```

## Frontend Changes

### InvoicesPage Component (`frontend/src/pages/InvoicesPage.tsx`)

#### 1. File Upload UI
```tsx
<FileInput
  label="Upload Physical Invoices"
  placeholder="Select files"
  multiple
  value={uploadedFiles}
  onChange={setUploadedFiles}
  accept="image/*,application/pdf"
/>
```

#### 2. Base64 Conversion
```typescript
const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
};
```

#### 3. Save with Attachments
```typescript
const save = async () => {
  const attachments: string[] = [];
  for (const file of uploadedFiles) {
    const base64 = await fileToBase64(file);
    attachments.push(`${file.name}::${base64}`);
  }
  
  await api.post('/invoices', { ...form, attachments });
};
```

#### 4. Attachments Column in Table
```tsx
<Table.Td>
  {inv.attachments && inv.attachments.length > 0 ? (
    <Badge
      color="blue"
      style={{ cursor: 'pointer' }}
      onClick={() => {
        setViewingAttachments(inv.attachments);
        setAttachmentModalOpen(true);
      }}
    >
      {inv.attachments.length} file(s)
    </Badge>
  ) : (
    <Text size="xs" c="dimmed">None</Text>
  )}
</Table.Td>
```

#### 5. Attachment Viewer Modal
```tsx
<Modal opened={attachmentModalOpen} title="Invoice Attachments" size="xl">
  <Stack>
    {viewingAttachments.map((attachment, idx) => {
      const [filename, base64] = attachment.split('::');
      const isPdf = filename.toLowerCase().endsWith('.pdf');
      
      return isPdf ? (
        <iframe src={base64} style={{ height: '600px' }} />
      ) : (
        <Image src={base64} fit="contain" />
      );
    })}
  </Stack>
</Modal>
```

## Storage Format

### PostgreSQL Array Storage
Files are stored as base64-encoded strings in a PostgreSQL text array:
```
{
  "filename.jpg::data:image/jpeg;base64,/9j/4AAQ...",
  "invoice.pdf::data:application/pdf;base64,JVBERi0..."
}
```

### Advantages
- No external file storage needed
- Atomic operations with invoice data
- Included in database backups
- Simple implementation

### Considerations
- Database size increases with file attachments
- 1MB base64 string ≈ 750KB original file
- Suitable for small to medium-sized documents
- For large files or high volume, consider S3/cloud storage

## Payment-Invoice Linking

### Schema Relationship
```prisma
model Invoice {
  id          String   @id @default(uuid())
  attachments String[] @default([])
  // ... other fields
}

model CashPayment {
  id        String  @id @default(uuid())
  invoiceId String?
  // ... other fields
}

model OfficialPayment {
  id        String  @id @default(uuid())
  invoiceId String?
  // ... other fields
}
```

### Usage
When creating payments from invoices, include the `invoiceId`:
```typescript
await api.post('/cash-payments', {
  // ... payment fields
  invoiceId: invoice.id
});
```

## Testing

1. **Create Invoice with Attachments**
   - Navigate to Invoices page
   - Click "New Invoice"
   - Fill in invoice details
   - Select multiple files (images/PDFs)
   - Save invoice

2. **View Attachments**
   - Click on the blue badge showing file count
   - Modal opens with all attachments
   - Images display inline
   - PDFs show in iframe viewer

3. **Verify Database**
   ```sql
   SELECT id, "invoiceNumber", array_length(attachments, 1) as file_count 
   FROM "Invoice" 
   WHERE array_length(attachments, 1) > 0;
   ```

## Future Enhancements

1. **File Storage Service Integration**
   - Move to S3/Azure Blob Storage for production
   - Store URLs instead of base64 data
   - Implement signed URLs for secure access

2. **Download Functionality**
   - Add download button for each attachment
   - Convert base64 back to file for download

3. **Thumbnail Generation**
   - Generate thumbnails for image previews
   - Faster loading in table view

4. **File Validation**
   - Size limits (e.g., 5MB per file)
   - Format validation
   - Virus scanning

5. **Payment Automation**
   - Auto-create payments when invoice marked as paid
   - Auto-link payments to invoices based on invoice number
   - Payment allocation UI improvements

## Migration Applied

The database schema was updated using:
```bash
npx prisma db push
```

This added:
- `attachments` column to Invoice table (text array)
- `invoiceId` column to CashPayment table (nullable UUID)
- `invoiceId` column to OfficialPayment table (nullable UUID)
