'use client';

import { useMockStore } from '@/store/mockStore';
import { Title, Card, Text, Group, Badge, Button, Table, ActionIcon, Divider, TextInput, Select, Grid, Tooltip, Kbd } from '@mantine/core';
import { IconEdit, IconTrash, IconPlus, IconCircleFilled, IconSearch, IconFilter, IconRefresh, IconX } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { useState, useRef } from 'react';
import { useHotkeys } from '@mantine/hooks';

export default function DataflowList() {
    const workflows = useMockStore((s: any) => s.workflows);
    const deleteWorkflow = useMockStore((s: any) => s.deleteWorkflow);
    const router = useRouter();

    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string | null>('ALL');
    const [ownerFilter, setOwnerFilter] = useState<string | null>('ALL');
    const searchInputRef = useRef<HTMLInputElement>(null);

    useHotkeys([
        ['mod+K', () => searchInputRef.current?.focus()],
        ['slash', () => searchInputRef.current?.focus()],
    ]);

    const getOwnerName = (id?: number) => id === 1 ? 'Alice Admin' : id === 2 ? 'Bob Data' : id === 3 ? 'Charlie Ops' : 'No Owner';

    const handleReset = () => {
        setSearch('');
        setStatusFilter('ALL');
        setOwnerFilter('ALL');
    };

    const filteredWorkflows = workflows.filter((wf: any) => {
        const ownerName = getOwnerName(wf.ownerId);
        const statusText = wf.active ? 'ENABLED' : 'DISABLED';

        const searchLower = search.toLowerCase();
        const matchesSearch =
            wf.name.toLowerCase().includes(searchLower) ||
            (wf.description && wf.description.toLowerCase().includes(searchLower)) ||
            ownerName.toLowerCase().includes(searchLower) ||
            statusText.toLowerCase().includes(searchLower);

        const matchesStatus = statusFilter === 'ALL' ||
            (statusFilter === 'ENABLED' && wf.active) ||
            (statusFilter === 'DISABLED' && !wf.active);

        const matchesOwner = ownerFilter === 'ALL' || wf.ownerId?.toString() === ownerFilter;

        return matchesSearch && matchesStatus && matchesOwner;
    });

    const rows = filteredWorkflows.map((wf: any) => {
        const ownerName = getOwnerName(wf.ownerId);

        return (
            <Table.Tr key={wf.id} className="hover:bg-[#111]">
                <Table.Td>
                    <Group gap="xs">
                        <IconCircleFilled size={6} color={wf.active ? '#00add0' : '#525252'} />
                        <Text fw={600}>{wf.name}</Text>
                    </Group>
                </Table.Td>
                <Table.Td>
                    <Text size="xs" className="mono-text" c={wf.active ? "blue.5" : "dimmed"}>
                        {wf.active ? 'ENABLED' : 'DISABLED'}
                    </Text>
                </Table.Td>
                <Table.Td>
                    <Text size="sm">{ownerName}</Text>
                </Table.Td>
                <Table.Td>
                    <Group gap="xs" justify="flex-end">
                        <ActionIcon variant="outline" color="blue" size="sm" onClick={() => router.push(`/admin/dataflow/${wf.id}`)}>
                            <IconEdit size="0.9rem" />
                        </ActionIcon>
                        <ActionIcon variant="outline" color="red" size="sm" onClick={() => deleteWorkflow(wf.id)}>
                            <IconTrash size="0.9rem" />
                        </ActionIcon>
                    </Group>
                </Table.Td>
            </Table.Tr>
        )
    });

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-end justify-between">
                <div>
                    <Text size="xs" c="dimmed" className="mono-text uppercase tracking-[0.2em] mb-1">Pipeline Registry</Text>
                    <Title order={2} c="white">Dataflow Management</Title>
                </div>
                <Button
                    leftSection={<IconPlus size="1rem" />}
                    variant="outline"
                    color="blue"
                    onClick={() => router.push('/admin/dataflow/new')}
                    className="mono-text uppercase tracking-wider"
                >
                    New Dataflow
                </Button>
            </div>

            <Card padding="8px" className="industrial-panel" withBorder={false} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid #222' }}>
                <Group gap="xs" wrap="nowrap">
                    <TextInput
                        ref={searchInputRef}
                        placeholder="Search name, status, owner..."
                        leftSection={<IconSearch size="0.9rem" stroke={1.5} />}
                        rightSection={
                            search ? (
                                <ActionIcon variant="transparent" color="gray" onClick={() => setSearch('')}>
                                    <IconX size="0.8rem" />
                                </ActionIcon>
                            ) : (
                                <Kbd size="xs" py={2} px={4} style={{ border: '1px solid #333', color: '#666', background: 'transparent' }}>/</Kbd>
                            )
                        }
                        value={search}
                        onChange={(e) => setSearch(e.currentTarget.value)}
                        variant="filled"
                        className="flex-1"
                        classNames={{
                            input: 'bg-transparent border-transparent focus:border-blue-500/50 transition-all duration-200 h-[36px]'
                        }}
                        styles={{
                            input: {
                                paddingRight: search ? '30px' : '40px'
                            }
                        }}
                    />
                    <Divider orientation="vertical" h={16} color="#333" style={{ alignSelf: 'center' }} />
                    <Select
                        placeholder="Status"
                        data={[
                            { value: 'ALL', label: 'All Statuses' },
                            { value: 'ENABLED', label: 'Enabled' },
                            { value: 'DISABLED', label: 'Disabled' },
                        ]}
                        value={statusFilter}
                        onChange={setStatusFilter}
                        variant="filled"
                        allowDeselect={false}
                        style={{ width: '140px' }}
                        classNames={{ input: 'bg-transparent border-transparent focus:border-blue-500/50 h-[36px]' }}
                    />
                    <Select
                        placeholder="Owner"
                        data={[
                            { value: 'ALL', label: 'All Owners' },
                            { value: '1', label: 'Alice Admin' },
                            { value: '2', label: 'Bob Data' },
                            { value: '3', label: 'Charlie Ops' },
                        ]}
                        value={ownerFilter}
                        onChange={setOwnerFilter}
                        variant="filled"
                        allowDeselect={false}
                        style={{ width: '160px' }}
                        classNames={{ input: 'bg-transparent border-transparent focus:border-blue-500/50 h-[36px]' }}
                    />
                    <Tooltip label="Reset Filters">
                        <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="lg"
                            onClick={handleReset}
                            className="h-[36px] w-[36px] hover:bg-[#222]"
                        >
                            <IconRefresh size="1.1rem" stroke={1.5} />
                        </ActionIcon>
                    </Tooltip>
                </Group>
            </Card>

            <Card padding="0" className="industrial-panel" withBorder={false}>
                <Table verticalSpacing="md" horizontalSpacing="lg">
                    <Table.Thead>
                        <Table.Tr className="border-b border-[#222]">
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Pipeline</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Status</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Owner</Text></Table.Th>
                            <Table.Th style={{ textAlign: 'right' }}><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Actions</Text></Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>{rows}</Table.Tbody>
                </Table>
                {filteredWorkflows.length === 0 && (
                    <Text ta="center" py="xl" c="dimmed" className="mono-text">NO MATCHING PIPELINES FOUND</Text>
                )}
            </Card>
        </div>
    );
}
