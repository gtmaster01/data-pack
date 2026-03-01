'use client';

import { useMockStore } from '@/store/mockStore';
import { Title, SimpleGrid, Card, Text, Group, Badge, Tooltip, Stack, Button, Divider, TextInput, ActionIcon, Kbd, Select, MultiSelect } from '@mantine/core';
import { IconSettingsAutomation, IconDatabase, IconClock, IconActivity, IconCircleFilled, IconSearch, IconX, IconRefresh } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { useState, useRef } from 'react';
import { useHotkeys } from '@mantine/hooks';

export function DashboardTiles() {
    const workflows = useMockStore(s => s.workflows);
    const dataItems = useMockStore(s => s.dataItems);
    const router = useRouter();

    const [search, setSearch] = useState('');
    const [tagFilter, setTagFilter] = useState<string[]>([]);
    const [ownerFilter, setOwnerFilter] = useState<string | null>('ALL');
    const searchInputRef = useRef<HTMLInputElement>(null);

    useHotkeys([
        ['mod+K', () => searchInputRef.current?.focus()],
        ['slash', () => searchInputRef.current?.focus()],
    ]);

    const handleReset = () => {
        setSearch('');
        setTagFilter([]);
        setOwnerFilter('ALL');
    };

    const getReadyCount = (wId: string) => dataItems.filter(d => d.workflowId === wId && !d.lockedUntil).length;

    const getOwnerName = (id?: number) => id === 1 ? 'ALICE ADMIN' : id === 2 ? 'BOB DATA' : id === 3 ? 'CHARLIE OPS' : 'UNASSIGNED';

    // Get unique tags for the filter
    const uniqueTags = Array.from(new Set(workflows.flatMap(wf => wf.tags?.map(t => t.label) || [])));
    const tagOptions = uniqueTags.map(tag => ({ value: tag, label: tag }));

    const filteredWorkflows = workflows.filter((wf: any) => {
        const ownerName = getOwnerName(wf.ownerId);
        const searchLower = search.toLowerCase();

        const matchesSearch =
            wf.name.toLowerCase().includes(searchLower) ||
            (wf.description && wf.description.toLowerCase().includes(searchLower)) ||
            ownerName.toLowerCase().includes(searchLower);

        const matchesTag = tagFilter.length === 0 || (wf.tags && wf.tags.some((t: any) => tagFilter.includes(t.label)));

        const matchesOwner = ownerFilter === 'ALL' || wf.ownerId?.toString() === ownerFilter;

        return matchesSearch && matchesTag && matchesOwner;
    });

    return (
        <Stack gap="xl">
            <div>
                <Text size="xs" c="dimmed" className="mono-text uppercase tracking-[0.2em] mb-1">System Overview</Text>
                <Title order={2} c="white">Dataflow Dashboard</Title>
            </div>

            <Card padding="8px" className="industrial-panel align-self-start" withBorder={false} style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid #222' }}>
                <Group gap="xs" wrap="nowrap">
                    <TextInput
                        ref={searchInputRef}
                        placeholder="Search systems..."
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
                        style={{ flexGrow: 1, minWidth: '250px' }}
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
                    <MultiSelect
                        placeholder="Filter by tags"
                        data={tagOptions}
                        value={tagFilter}
                        onChange={setTagFilter}
                        variant="filled"
                        style={{ width: '250px' }}
                        searchable
                        clearable
                        hidePickedOptions
                        classNames={{ input: 'bg-transparent border-transparent focus:border-blue-500/50 h-[36px] overflow-y-auto' }}
                        styles={{
                            input: {
                                display: 'flex',
                                alignItems: 'center',
                                paddingLeft: '8px'
                            }
                        }}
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
                        style={{ width: '150px' }}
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

            <SimpleGrid cols={3} spacing="md">
                {filteredWorkflows.map((wf) => (
                    <Card
                        key={wf.id}
                        padding="lg"
                        className={wf.active ? 'industrial-panel-active industrial-panel-hover' : 'industrial-panel industrial-panel-hover'}
                        withBorder={false}
                    >
                        {/* Header */}
                        <Group justify="space-between" mb="sm">
                            <Group gap="xs">
                                <IconCircleFilled size={8} color={wf.active ? '#00add0' : '#525252'} />
                                <Text size="xs" className="mono-text uppercase tracking-widest" c={wf.active ? 'blue.5' : 'dimmed'}>
                                    {wf.active ? 'ONLINE' : 'OFFLINE'}
                                </Text>
                            </Group>
                            <Text size="xs" className="mono-text" c="dimmed">ID: {wf.id.toUpperCase()}</Text>
                        </Group>

                        <Text fw={700} size="lg" c="white" mb={0}>{wf.name}</Text>
                        <Text size="xs" c="blue.4" className="mono-text mb-2" style={{ opacity: 0.8 }}>
                            OWNER: {wf.ownerId === 1 ? 'ALICE ADMIN' : wf.ownerId === 2 ? 'BOB DATA' : wf.ownerId === 3 ? 'CHARLIE OPS' : 'UNASSIGNED'}
                        </Text>

                        {/* Workflow Tags */}
                        <Group gap={5} mb="sm">
                            {wf.tags?.map((tag: any) => (
                                <Badge
                                    key={tag.label}
                                    variant="outline"
                                    color={tag.color || 'gray'}
                                    size="xs"
                                    className="mono-text"
                                    radius="sm"
                                >
                                    {tag.label}
                                </Badge>
                            ))}
                        </Group>

                        <Tooltip label={wf.description} position="top" withArrow multiline w={280}>
                            <Text size="sm" c="dimmed" lineClamp={1} mb="md" style={{ cursor: 'help' }}>
                                {wf.description}
                            </Text>
                        </Tooltip>

                        <Divider color="dark.4" mb="md" />

                        {/* Last Run or extra info could go here if needed, but keeping it clean */}
                        <Button
                            fullWidth
                            variant="outline"
                            color="blue"
                            onClick={() => router.push(`/user/execute/${wf.id}`)}
                            disabled={!wf.active}
                            className="mono-text uppercase tracking-wider"
                            size="sm"
                        >
                            Request Data →
                        </Button>
                    </Card>
                ))}
            </SimpleGrid>
            {filteredWorkflows.length === 0 && (
                <Text ta="center" py="xl" c="dimmed" className="mono-text">NO SYSTEMS FOUND MATCHING YOUR SEARCH</Text>
            )}
        </Stack>
    );
}
