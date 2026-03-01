'use client';

import { Title, Card, Text, Group, Badge, Button, Table, ActionIcon, Avatar } from '@mantine/core';
import { IconShieldLock, IconUserMinus, IconUserPlus, IconCircleFilled } from '@tabler/icons-react';

export default function AccessManagement() {
    const users = [
        { id: 1, name: 'Alice Admin', email: 'alice@datapack.internal', role: 'Super Admin', status: 'Active' },
        { id: 2, name: 'Bob Data', email: 'bob@datapack.internal', role: 'Workflow Admin', status: 'Active' },
        { id: 3, name: 'Charlie Ops', email: 'charlie@datapack.internal', role: 'Viewer', status: 'Suspended' },
    ];

    const rows = users.map((u) => (
        <Table.Tr key={u.id} className="hover:bg-[#111]">
            <Table.Td>
                <Group gap="sm">
                    <Avatar color="blue" radius={0} size="sm" className="mono-text">{u.name.charAt(0)}</Avatar>
                    <div>
                        <Text fw={500}>{u.name}</Text>
                        <Text size="xs" c="dimmed" className="mono-text">{u.email}</Text>
                    </div>
                </Group>
            </Table.Td>
            <Table.Td>
                <Text size="xs" className="mono-text" c={u.role.includes('Admin') ? "blue.5" : "dimmed"}>
                    {u.role.toUpperCase()}
                </Text>
            </Table.Td>
            <Table.Td>
                <Group gap="xs">
                    <IconCircleFilled size={6} color={u.status === 'Active' ? '#00add0' : '#ef4444'} />
                    <Text size="xs" className="mono-text">{u.status.toUpperCase()}</Text>
                </Group>
            </Table.Td>
            <Table.Td>
                <Group gap="xs" justify="flex-end">
                    <ActionIcon variant="outline" color="blue" size="sm"><IconShieldLock size="0.9rem" /></ActionIcon>
                    <ActionIcon variant="outline" color="red" size="sm"><IconUserMinus size="0.9rem" /></ActionIcon>
                </Group>
            </Table.Td>
        </Table.Tr>
    ));

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-end justify-between">
                <div>
                    <Text size="xs" c="dimmed" className="mono-text uppercase tracking-[0.2em] mb-1">Identity & Permissions</Text>
                    <Title order={2} c="white">Access Management</Title>
                </div>
                <Button leftSection={<IconUserPlus size="1rem" />} variant="outline" color="blue" className="mono-text uppercase tracking-wider">
                    Invite User
                </Button>
            </div>

            <Card padding="0" className="industrial-panel" withBorder={false}>
                <Table verticalSpacing="md" horizontalSpacing="lg">
                    <Table.Thead>
                        <Table.Tr className="border-b border-[#222]">
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Identity</Text></Table.Th>
                            <Table.Th><Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Role</Text></Table.Th>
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
