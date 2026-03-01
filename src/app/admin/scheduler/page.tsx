'use client';

import { Title, Card, Text, Group, Badge, Button, Table, ActionIcon } from '@mantine/core';
import { IconClock, IconEdit, IconTrash, IconPlus, IconCircleFilled } from '@tabler/icons-react';

export default function SchedulerManagement() {
    const triggers = [
        { id: 1, name: 'Nightly Sync', type: 'CRON', target: 'Customer Enrichment Engine', schedule: '0 0 * * *', active: true },
        { id: 2, name: 'GitHub Release Hook', type: 'WEBHOOK', target: 'Sales Aggregation Nightly', schedule: 'on:release', active: false },
        { id: 3, name: 'Bi-Hourly Refresh', type: 'CRON', target: 'Customer Enrichment Engine', schedule: '0 */2 * * *', active: true },
    ];

    const rows = triggers.map((t) => (
        <Table.Tr key={t.id} className="hover:bg-[#111]">
            <Table.Td>
                <Group gap="xs">
                    <IconCircleFilled size={6} color={t.active ? '#00add0' : '#525252'} />
                    <Text fw={500}>{t.name}</Text>
                </Group>
            </Table.Td>
            <Table.Td><Text className="mono-text" size="xs" c="blue.5">{t.type}</Text></Table.Td>
            <Table.Td><Text size="sm">{t.target}</Text></Table.Td>
            <Table.Td><Text className="mono-text" size="sm" c="white">{t.schedule}</Text></Table.Td>
            <Table.Td>
                <Text size="xs" className="mono-text" c={t.active ? "blue.5" : "dimmed"}>
                    {t.active ? 'ACTIVE' : 'DISABLED'}
                </Text>
            </Table.Td>
            <Table.Td>
                <Group gap="xs" justify="flex-end">
                    <ActionIcon variant="outline" color="blue" size="sm"><IconEdit size="0.9rem" /></ActionIcon>
                    <ActionIcon variant="outline" color="red" size="sm"><IconTrash size="0.9rem" /></ActionIcon>
                </Group>
            </Table.Td>
        </Table.Tr>
    ));

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-end justify-between">
                <div>
                    <Text size="xs" c="dimmed" className="mono-text uppercase tracking-[0.2em] mb-1">Automation Engine</Text>
                    <Title order={2} c="white">Scheduler Management</Title>
                </div>
                <Button leftSection={<IconPlus size="1rem" />} variant="outline" color="blue" className="mono-text uppercase tracking-wider">
                    New Trigger
                </Button>
            </div>

            <Card padding="0" className="industrial-panel" withBorder={false}>
                <Table verticalSpacing="md" horizontalSpacing="lg">
                    <Table.Thead>
                        <Table.Tr className="border-b border-[#222]">
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Trigger</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Type</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Target</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Schedule</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Status</Text></Table.Th>
                            <Table.Th style={{ textAlign: 'right' }}><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Actions</Text></Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>{rows}</Table.Tbody>
                </Table>
            </Card>
        </div>
    );
}
