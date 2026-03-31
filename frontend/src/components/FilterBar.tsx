import { useEffect, useState } from 'react';
import { Card, SimpleGrid, MultiSelect, Button, Select, Text } from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import dayjs from 'dayjs';
import { api } from '../api/client';
import { useFilters } from '../hooks/useFilters';

const datePresetOptions = [
  { value: 'today', label: 'Today' },
  { value: 'this_week', label: 'This Week' },
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
];

type Option = { value: string; label: string };

type Props = {
  showEmployees?: boolean;
};

export const FilterBar: React.FC<Props> = ({ showEmployees }) => {
  const { filters, setFilter, resetFilters } = useFilters();
  const [parties, setParties] = useState<Option[]>([]);
  const [categories, setCategories] = useState<Option[]>([]);
  const [projects, setProjects] = useState<Option[]>([]);
  const [tags, setTags] = useState<Option[]>([]);

  useEffect(() => {
    const load = async () => {
      const [clientsRes, vendorsRes, employeesRes, categoriesRes, projectsRes, tagsRes] = await Promise.all([
        api.get('/clients?pageSize=1000'),
        api.get('/vendors?pageSize=1000'),
        showEmployees ? api.get('/employees') : Promise.resolve({ data: [] }),
        api.get('/categories'),
        api.get('/projects'),
        api.get('/tags'),
      ]);
      const partyOptions: Option[] = [
        ...clientsRes.data.data.map((c: any) => ({ value: c.id, label: `Client: ${c.name}` })),
        ...vendorsRes.data.data.map((v: any) => ({ value: v.id, label: `Vendor: ${v.name}` })),
        ...((employeesRes.data || []) as any[]).map((e: any) => ({ value: e.id, label: `Employee: ${e.name}` })),
      ];
      setParties(partyOptions);
      setCategories(categoriesRes.data.map((c: any) => ({ value: c.id, label: c.name })));
      setProjects(projectsRes.data.map((p: any) => ({ value: p.id, label: p.name })));
      setTags(tagsRes.data.map((t: any) => ({ value: t.id, label: t.name })));
    };
    load();
  }, [showEmployees]);

  return (
    <Card withBorder p="md">
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3, lg: 4 }} spacing="md">
        <DatePickerInput
          label="Start Date"
          placeholder="Select start"
          value={filters.startDate ? new Date(filters.startDate) : null}
          onChange={(value) => setFilter('startDate', value ? dayjs(value).format('YYYY-MM-DD') : undefined)}
          clearable
        />
        <DatePickerInput
          label="End Date"
          placeholder="Select end"
          value={filters.endDate ? new Date(filters.endDate) : null}
          onChange={(value) => setFilter('endDate', value ? dayjs(value).format('YYYY-MM-DD') : undefined)}
          clearable
        />
        <Select
          label="Date Preset"
          placeholder="Quick select"
          clearable
          data={datePresetOptions}
          value={filters.datePreset}
          onChange={(value) => setFilter('datePreset', value || undefined)}
        />
        <MultiSelect
          label="Parties"
          placeholder="Filter parties"
          searchable
          data={parties}
          value={filters.partyIds ? filters.partyIds.split(',') : []}
          onChange={(values) => setFilter('partyIds', values.join(','))}
          clearable
        />
        <MultiSelect
          label="Categories"
          placeholder="Filter categories"
          data={categories}
          value={filters.categoryIds ? filters.categoryIds.split(',') : []}
          onChange={(values) => setFilter('categoryIds', values.join(','))}
          clearable
        />
        <MultiSelect
          label="Projects"
          placeholder="Filter projects"
          data={projects}
          value={filters.projectIds ? filters.projectIds.split(',') : []}
          onChange={(values) => setFilter('projectIds', values.join(','))}
          clearable
        />
        <MultiSelect
          label="Tags"
          placeholder="Filter tags"
          data={tags}
          value={filters.tagIds ? filters.tagIds.split(',') : []}
          onChange={(values) => setFilter('tagIds', values.join(','))}
          clearable
        />
        <div style={{ display: 'flex', alignItems: 'flex-end' }}>
          <Button variant="outline" onClick={resetFilters} fullWidth>
            Reset Filters
          </Button>
        </div>
      </SimpleGrid>
      <Text size="xs" c="dimmed" mt="sm">
        💡 Filters sync to the URL so you can bookmark or share exact report states.
      </Text>
    </Card>
  );
};
