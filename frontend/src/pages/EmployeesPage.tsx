import { useEffect, useState } from 'react';
import { Card, Table, TextInput, Button, Group, Text, NumberInput, Select, ActionIcon, Modal } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import { notifications } from '@mantine/notifications';
import { modals } from '@mantine/modals';
import { api } from '../api/client';

const EmployeesPage = () => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [policies, setPolicies] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', email: '', position: '' });
  const [policy, setPolicy] = useState({ employeeId: '', baseSalary: 0, officialSalary: 0, cashSalary: 0, allowances: 0, cashIncentives: 0, startDate: '' });
  const [editingEmployee, setEditingEmployee] = useState<any>(null);
  const [editingPolicy, setEditingPolicy] = useState<any>(null);
  const [showEditEmployeeModal, setShowEditEmployeeModal] = useState(false);
  const [showEditPolicyModal, setShowEditPolicyModal] = useState(false);

  const load = async () => {
    const [empRes, policyRes] = await Promise.all([
      api.get('/employees'),
      api.get('/salaries/policies')
    ]);
    setEmployees(empRes.data);
    setPolicies(policyRes.data);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    try {
      const data = {
        name: form.name,
        email: form.email || undefined,
        position: form.position || undefined,
      };
      await api.post('/employees', data);
      notifications.show({ color: 'green', message: 'Employee saved' });
      setForm({ name: '', email: '', position: '' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to save' });
    }
  };

  const savePolicy = async () => {
    try {
      if (!policy.employeeId) {
        notifications.show({ color: 'red', message: 'Please select an employee' });
        return;
      }
      await api.post('/salaries/policies', policy);
      notifications.show({ color: 'green', message: 'Salary policy saved' });
      setPolicy({ employeeId: '', baseSalary: 0, officialSalary: 0, cashSalary: 0, allowances: 0, cashIncentives: 0, startDate: '' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to save' });
    }
  };

  const updateEmployee = async () => {
    try {
      await api.put(`/employees/${editingEmployee.id}`, {
        name: editingEmployee.name,
        email: editingEmployee.email || undefined,
        position: editingEmployee.position || undefined,
      });
      notifications.show({ color: 'green', message: 'Employee updated' });
      setShowEditEmployeeModal(false);
      setEditingEmployee(null);
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to update' });
    }
  };

  const updatePolicy = async () => {
    try {
      await api.put(`/salaries/policies/${editingPolicy.id}`, {
        employeeId: editingPolicy.employeeId,
        baseSalary: editingPolicy.baseSalary,
        allowances: editingPolicy.allowances || 0,
        cashIncentives: editingPolicy.cashIncentives || 0,
        startDate: editingPolicy.startDate,
      });
      notifications.show({ color: 'green', message: 'Salary policy updated' });
      setShowEditPolicyModal(false);
      setEditingPolicy(null);
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to update' });
    }
  };

  const deleteEmployee = (id: string, name: string) => {
    modals.openConfirmModal({
      title: 'Delete Employee',
      children: <Text>Are you sure you want to delete {name}? This action cannot be undone.</Text>,
      labels: { confirm: 'Delete', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        try {
          await api.delete(`/employees/${id}`);
          notifications.show({ color: 'green', message: 'Employee deleted' });
          load();
        } catch (err: any) {
          notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to delete' });
        }
      },
    });
  };

  const deletePolicy = (id: string, employeeName: string) => {
    modals.openConfirmModal({
      title: 'Delete Salary Policy',
      children: <Text>Are you sure you want to delete the salary policy for {employeeName}?</Text>,
      labels: { confirm: 'Delete', cancel: 'Cancel' },
      confirmProps: { color: 'red' },
      onConfirm: async () => {
        try {
          await api.delete(`/salaries/policies/${id}`);
          notifications.show({ color: 'green', message: 'Salary policy deleted' });
          load();
        } catch (err: any) {
          notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to delete' });
        }
      },
    });
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Text fw={700}>Employees</Text>
      </Group>
      <Card withBorder mb="md">
        <Group grow>
          <TextInput label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.currentTarget.value })} />
          <TextInput label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.currentTarget.value })} />
          <TextInput label="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.currentTarget.value })} />
          <Button mt={22} onClick={save}>
            Add
          </Button>
        </Group>
      </Card>
      <Card withBorder mb="md">
        <Text fw={600} mb="sm">Set Salary Policy (Only 1 per Employee)</Text>
        <Group grow mb="sm">
          <Select
            label="Employee"
            placeholder="Select employee"
            data={employees.map((e) => ({ value: e.id, label: e.name }))}
            value={policy.employeeId}
            onChange={(val) => setPolicy({ ...policy, employeeId: val || '' })}
            searchable
          />
          <NumberInput 
            label="Base Salary (Total)" 
            value={policy.baseSalary} 
            onChange={(val) => setPolicy({ ...policy, baseSalary: Number(val) || 0 })} 
            min={0}
            prefix="$"
            description="Total salary amount"
          />
        </Group>
        <Group grow mb="sm">
          <NumberInput 
            label="💵 Cash Salary" 
            value={policy.cashSalary} 
            onChange={(val) => setPolicy({ ...policy, cashSalary: Number(val) || 0 })} 
            min={0}
            prefix="$"
            description="Cash portion"
          />
          <NumberInput 
            label="📝 Official Salary" 
            value={policy.officialSalary} 
            onChange={(val) => setPolicy({ ...policy, officialSalary: Number(val) || 0 })} 
            min={0}
            prefix="$"
            description="Official/Bank portion"
          />
        </Group>
        <Group grow mb="sm">
          <NumberInput 
            label="Allowances" 
            value={policy.allowances} 
            onChange={(val) => setPolicy({ ...policy, allowances: Number(val) || 0 })} 
            min={0}
            prefix="$"
          />
          <NumberInput 
            label="Cash Incentives" 
            value={policy.cashIncentives} 
            onChange={(val) => setPolicy({ ...policy, cashIncentives: Number(val) || 0 })} 
            min={0}
            prefix="$"
          />
          <TextInput 
            label="Start Date" 
            placeholder="YYYY-MM-DD" 
            value={policy.startDate} 
            onChange={(e) => setPolicy({ ...policy, startDate: e.currentTarget.value })} 
          />
        </Group>
        <Button onClick={savePolicy}>Save Salary Policy</Button>
      </Card>
      <Card withBorder>
        <Text fw={600} mb="sm">Employees & Salary Policies</Text>
        <Table striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Email</Table.Th>
              <Table.Th>Position</Table.Th>
              <Table.Th>Base Salary</Table.Th>
              <Table.Th>💵 Cash</Table.Th>
              <Table.Th>📝 Official</Table.Th>
              <Table.Th>Allowances</Table.Th>
              <Table.Th>Cash Incentives</Table.Th>
              <Table.Th>Total</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {employees.map((e) => {
              const empPolicy = policies.find(p => p.employeeId === e.id);
              const total = empPolicy ? Number(empPolicy.baseSalary) + Number(empPolicy.allowances || 0) + Number(empPolicy.cashIncentives || 0) : 0;
              return (
                <Table.Tr key={e.id}>
                  <Table.Td fw={500}>{e.name}</Table.Td>
                  <Table.Td>{e.email || '-'}</Table.Td>
                  <Table.Td>{e.position || '-'}</Table.Td>
                  <Table.Td>${empPolicy?.baseSalary?.toLocaleString() || '0'}</Table.Td>
                  <Table.Td c="orange">${empPolicy?.cashSalary?.toLocaleString() || '0'}</Table.Td>
                  <Table.Td c="blue">${empPolicy?.officialSalary?.toLocaleString() || '0'}</Table.Td>
                  <Table.Td>${empPolicy?.allowances?.toLocaleString() || '0'}</Table.Td>
                  <Table.Td>${empPolicy?.cashIncentives?.toLocaleString() || '0'}</Table.Td>
                  <Table.Td fw={700}>${total.toLocaleString()}</Table.Td>
                  <Table.Td>
                    <Group gap="xs">
                      <ActionIcon 
                        color="blue" 
                        variant="subtle" 
                        onClick={() => {
                          setEditingEmployee(e);
                          setShowEditEmployeeModal(true);
                        }}
                      >
                        <IconEdit size={16} />
                      </ActionIcon>
                      <ActionIcon 
                        color="red" 
                        variant="subtle" 
                        onClick={() => deleteEmployee(e.id, e.name)}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                      {empPolicy && (
                        <>
                          <ActionIcon 
                            color="teal" 
                            variant="subtle" 
                            onClick={() => {
                              setEditingPolicy(empPolicy);
                              setShowEditPolicyModal(true);
                            }}
                            title="Edit Salary Policy"
                          >
                            <IconEdit size={16} />
                          </ActionIcon>
                          <ActionIcon 
                            color="orange" 
                            variant="subtle" 
                            onClick={() => deletePolicy(empPolicy.id, e.name)}
                            title="Delete Salary Policy"
                          >
                            <IconTrash size={16} />
                          </ActionIcon>
                        </>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Card>

      {/* Edit Employee Modal */}
      <Modal
        opened={showEditEmployeeModal}
        onClose={() => {
          setShowEditEmployeeModal(false);
          setEditingEmployee(null);
        }}
        title="Edit Employee"
      >
        {editingEmployee && (
          <div>
            <TextInput 
              label="Name" 
              value={editingEmployee.name} 
              onChange={(e) => setEditingEmployee({ ...editingEmployee, name: e.currentTarget.value })} 
              mb="sm"
            />
            <TextInput 
              label="Email" 
              value={editingEmployee.email || ''} 
              onChange={(e) => setEditingEmployee({ ...editingEmployee, email: e.currentTarget.value })} 
              mb="sm"
            />
            <TextInput 
              label="Position" 
              value={editingEmployee.position || ''} 
              onChange={(e) => setEditingEmployee({ ...editingEmployee, position: e.currentTarget.value })} 
              mb="sm"
            />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setShowEditEmployeeModal(false)}>Cancel</Button>
              <Button onClick={updateEmployee}>Save</Button>
            </Group>
          </div>
        )}
      </Modal>

      {/* Edit Salary Policy Modal */}
      <Modal
        opened={showEditPolicyModal}
        onClose={() => {
          setShowEditPolicyModal(false);
          setEditingPolicy(null);
        }}
        title="Edit Salary Policy"
      >
        {editingPolicy && (
          <div>
            <NumberInput 
              label="Base Salary" 
              value={Number(editingPolicy.baseSalary)} 
              onChange={(val) => setEditingPolicy({ ...editingPolicy, baseSalary: Number(val) || 0 })} 
              min={0}
              prefix="$"
              mb="sm"
            />
            <NumberInput 
              label="Allowances" 
              value={Number(editingPolicy.allowances || 0)} 
              onChange={(val) => setEditingPolicy({ ...editingPolicy, allowances: Number(val) || 0 })} 
              min={0}
              prefix="$"
              mb="sm"
            />
            <NumberInput 
              label="Cash Incentives" 
              value={Number(editingPolicy.cashIncentives || 0)} 
              onChange={(val) => setEditingPolicy({ ...editingPolicy, cashIncentives: Number(val) || 0 })} 
              min={0}
              prefix="$"
              mb="sm"
            />
            <TextInput 
              label="Start Date" 
              placeholder="YYYY-MM-DD" 
              value={editingPolicy.startDate?.split('T')[0] || ''} 
              onChange={(e) => setEditingPolicy({ ...editingPolicy, startDate: e.currentTarget.value })} 
              mb="sm"
            />
            <Group justify="flex-end" mt="md">
              <Button variant="default" onClick={() => setShowEditPolicyModal(false)}>Cancel</Button>
              <Button onClick={updatePolicy}>Save</Button>
            </Group>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default EmployeesPage;
