import { useEffect, useState } from 'react';
import { Card, Group, TextInput, Button, Table, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';

const SettingsPage = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [tags, setTags] = useState<any[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [projectName, setProjectName] = useState('');
  const [tagName, setTagName] = useState('');

  const load = async () => {
    const [c, p, t] = await Promise.all([api.get('/categories'), api.get('/projects'), api.get('/tags')]);
    setCategories(c.data);
    setProjects(p.data);
    setTags(t.data);
  };

  useEffect(() => {
    load();
  }, []);

  const saveCategory = async () => {
    await api.post('/categories', { name: categoryName });
    notifications.show({ color: 'green', message: 'Category added' });
    setCategoryName('');
    load();
  };
  const saveProject = async () => {
    await api.post('/projects', { name: projectName });
    notifications.show({ color: 'green', message: 'Project added' });
    setProjectName('');
    load();
  };
  const saveTag = async () => {
    await api.post('/tags', { name: tagName });
    notifications.show({ color: 'green', message: 'Tag added' });
    setTagName('');
    load();
  };

  const list = (title: string, data: any[], value: string, setValue: (val: string) => void, onSave: () => void) => (
    <Card withBorder>
      <Group mb="sm">
        <Text fw={600}>{title}</Text>
      </Group>
      <Group mb="md">
        <TextInput label={title} value={value} onChange={(e) => setValue(e.currentTarget.value)} />
        <Button mt={22} onClick={onSave}>
          Add
        </Button>
      </Group>
      <Table>
        <Table.Tbody>
          {data.map((item) => (
            <Table.Tr key={item.id}>
              <Table.Td>{item.name}</Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Card>
  );

  return (
    <div>
      <Text fw={700} mb="md">
        Settings (ADMIN only)
      </Text>
      <Group align="flex-start" grow>
        {list('Categories', categories, categoryName, setCategoryName, saveCategory)}
        {list('Projects', projects, projectName, setProjectName, saveProject)}
        {list('Tags', tags, tagName, setTagName, saveTag)}
      </Group>
    </div>
  );
};

export default SettingsPage;
