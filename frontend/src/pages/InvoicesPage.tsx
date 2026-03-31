import { useEffect, useState } from 'react';
import { Card, Table, Group, Button, Modal, TextInput, NumberInput, Text, Select, Radio, Stack, FileInput, Badge, Image } from '@mantine/core';
import dayjs from 'dayjs';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';
import { FilterBar } from '../components/FilterBar';
import { useFilters } from '../hooks/useFilters';

const InvoicesPage = () => {
  const { toQueryString, paymentFilter } = useFilters();
  const [invoices, setInvoices] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<'cash' | 'taxable'>('taxable');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [viewingAttachments, setViewingAttachments] = useState<string[]>([]);
  const [attachmentModalOpen, setAttachmentModalOpen] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    invoiceNumber: '',
    invoiceDate: dayjs().format('YYYY-MM-DD'),
    dueDate: dayjs().add(14, 'day').format('YYYY-MM-DD'),
    taxPercent: 5,
    lineItems: [{ description: 'Service', qty: 1, rate: 0 }],
  });

  const load = async () => {
    const res = await api.get(`/invoices${toQueryString()}`);
    setInvoices(res.data.data);
  };

  const loadClients = async () => {
    const res = await api.get('/clients?pageSize=1000');
    setClients(res.data.data);
  };

  useEffect(() => {
    load();
    loadClients();
  }, [toQueryString, paymentFilter]);

  const save = async () => {
    try {
      // Convert uploaded files to base64
      const attachments: string[] = [];
      for (const file of uploadedFiles) {
        const base64 = await fileToBase64(file);
        attachments.push(`${file.name}::${base64}`);
      }

      if (paymentType === 'taxable') {
        await api.post('/invoices', { ...form, attachments });
        notifications.show({ color: 'green', message: 'Invoice saved' });
      } else {
        // Create invoice with zero tax for cash payments
        await api.post('/invoices', {
          ...form,
          taxPercent: 0,
          attachments,
        });
        notifications.show({ color: 'green', message: 'Cash invoice saved' });
      }
      setOpen(false);
      setUploadedFiles([]);
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to save' });
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });
  };

  const updateInvoiceStatus = async (invoiceId: string, status: string) => {
    try {
      await api.patch(`/invoices/${invoiceId}/status`, { status });
      notifications.show({ color: 'green', message: 'Status updated' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: 'Failed to update status' });
    }
  };

  const deleteInvoice = async (invoiceId: string) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;
    try {
      await api.delete(`/invoices/${invoiceId}`);
      notifications.show({ color: 'green', message: 'Invoice deleted' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: 'Failed to delete' });
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Text fw={700}>Invoices / Receivables</Text>
        <Button onClick={() => setOpen(true)}>New Invoice</Button>
      </Group>
      <FilterBar />
      <Card withBorder mt="md">
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Invoice #</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th>Client</Table.Th>
              <Table.Th>Due</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Total</Table.Th>
              <Table.Th>Remaining</Table.Th>
              <Table.Th>Attachments</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {invoices.map((inv) => (
              <Table.Tr key={inv.id}>
                <Table.Td>{inv.invoiceNumber}</Table.Td>
                <Table.Td>
                  <Badge color={Number(inv.taxPercent) > 0 ? 'blue' : 'green'} size="sm">
                    {Number(inv.taxPercent) > 0 ? '📝 Official' : '💵 Cash'}
                  </Badge>
                </Table.Td>
                <Table.Td>{inv.client?.name}</Table.Td>
                <Table.Td>{dayjs(inv.dueDate).format('YYYY-MM-DD')}</Table.Td>
                <Table.Td>
                  <Select
                    value={inv.status}
                    onChange={(val) => updateInvoiceStatus(inv.id, val!)}
                    data={[
                      { value: 'draft', label: 'Draft' },
                      { value: 'sent', label: 'Sent' },
                      { value: 'partially_paid', label: 'Partially Paid' },
                      { value: 'paid', label: 'Paid' },
                      { value: 'overdue', label: 'Overdue' },
                    ]}
                    size="xs"
                  />
                </Table.Td>
                <Table.Td>{Number(inv.totalAmount).toLocaleString()}</Table.Td>
                <Table.Td>{Number(inv.remaining).toLocaleString()}</Table.Td>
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
                <Table.Td>
                  <Button size="xs" variant="light" color="red" onClick={() => deleteInvoice(inv.id)}>
                    Delete
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>

      <Modal opened={open} onClose={() => setOpen(false)} title="New Invoice" size="lg">
        <Stack>
          <Radio.Group
            label="Payment Type"
            value={paymentType}
            onChange={(val) => setPaymentType(val as 'cash' | 'taxable')}
          >
            <Group mt="xs">
              <Radio value="cash" label="Cash Payment" />
              <Radio value="taxable" label="Taxable Payment (Official)" />
            </Group>
          </Radio.Group>
          
          <Select
            label="Client"
            searchable
            data={clients.map((c) => ({ value: c.id, label: c.name }))}
            value={form.clientId}
            onChange={(val) => setForm({ ...form, clientId: val || '' })}
          />
          <TextInput
            label="Invoice #"
            value={form.invoiceNumber}
            onChange={(e) => setForm({ ...form, invoiceNumber: e.currentTarget.value })}
          />
          <TextInput
            label="Invoice Date"
            type="date"
            value={form.invoiceDate}
            onChange={(e) => setForm({ ...form, invoiceDate: e.currentTarget.value })}
          />
          {paymentType === 'taxable' && (
            <>
              <TextInput
                label="Due Date"
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.currentTarget.value })}
              />
              <NumberInput
                label="Tax %"
                value={form.taxPercent}
                onChange={(val) => setForm({ ...form, taxPercent: Number(val) })}
              />
            </>
          )}
          <NumberInput
            label="Amount"
            value={form.lineItems[0].rate}
            onChange={(val) => setForm({ ...form, lineItems: [{ ...form.lineItems[0], rate: Number(val) }] })}
          />
          
          <FileInput
            label="Upload Physical Invoices"
            placeholder="Select files"
            multiple
            value={uploadedFiles}
            onChange={(files) => setUploadedFiles(files || [])}
            description="Upload scanned copies or photos of physical invoices"
            accept="image/*,application/pdf"
          />
          {uploadedFiles.length > 0 && (
            <Text size="xs" c="dimmed">
              {uploadedFiles.length} file(s) selected: {uploadedFiles.map(f => f.name).join(', ')}
            </Text>
          )}
          
          <Button fullWidth onClick={save}>
            Save {paymentType === 'cash' ? 'Cash Payment' : 'Invoice'}
          </Button>
        </Stack>
      </Modal>

      <Modal 
        opened={attachmentModalOpen} 
        onClose={() => setAttachmentModalOpen(false)} 
        title="Invoice Attachments" 
        size="xl"
      >
        <Stack>
          {viewingAttachments.map((attachment, idx) => {
            const [filename, base64] = attachment.split('::');
            const isPdf = filename.toLowerCase().endsWith('.pdf');
            
            return (
              <div key={idx}>
                <Text size="sm" fw={500} mb="xs">{filename}</Text>
                {isPdf ? (
                  <iframe 
                    src={base64} 
                    style={{ width: '100%', height: '600px', border: '1px solid #ddd' }}
                    title={filename}
                  />
                ) : (
                  <Image 
                    src={base64} 
                    alt={filename}
                    fit="contain"
                    style={{ maxHeight: '600px' }}
                  />
                )}
              </div>
            );
          })}
        </Stack>
      </Modal>
    </div>
  );
};

export default InvoicesPage;
