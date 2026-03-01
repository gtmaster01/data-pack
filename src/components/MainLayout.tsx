'use client';

import { AppShell, Burger, Group, NavLink, Text, Button } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useMockStore } from '@/store/mockStore';
import { IconSettingsAutomation, IconClock, IconUsers, IconDatabase } from '@tabler/icons-react';
import { usePathname, useRouter } from 'next/navigation';

export function MainLayout({ children }: { children: React.ReactNode }) {
    const [opened, { toggle }] = useDisclosure();
    const role = useMockStore((s: any) => s.currentUserRole);
    const setRole = useMockStore((s: any) => s.setCurrentUserRole);
    const pathname = usePathname();
    const router = useRouter();

    const handleSetRole = (newRole: 'admin' | 'user') => {
        setRole(newRole);
        router.push(newRole === 'admin' ? '/admin' : '/user');
    };

    const navItems = [
        { label: 'Workspace', icon: IconDatabase, link: '/user', roles: ['user', 'admin'] },
        { label: 'Dataflows', icon: IconSettingsAutomation, link: '/admin/dataflow', roles: ['admin'] },
        { label: 'Scheduler', icon: IconClock, link: '/admin/scheduler', roles: ['admin'] },
        { label: 'Access Control', icon: IconUsers, link: '/admin/access', roles: ['admin'] },
    ];

    return (
        <AppShell
            header={{ height: 60 }}
            navbar={{ width: 280, breakpoint: 'sm', collapsed: { mobile: !opened } }}
            padding="md"
            className="bg-[#050505]"
        >
            <AppShell.Header className="industrial-panel border-b border-[#222] flex items-center justify-between px-6 rounded-none">
                <Group h="100%">
                    <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
                    <Text size="xl" fw={700} c="white" className="tracking-widest uppercase">
                        Data<span style={{ color: 'var(--mantine-primary-color-5)' }}>Pack</span>
                    </Text>
                </Group>

                <Group>
                    <Text size="xs" c="dimmed" className="mono-text uppercase tracking-widest">Active Role:</Text>
                    <Button
                        variant={role === 'admin' ? 'filled' : 'outline'}
                        color="blue"
                        size="xs"
                        onClick={() => handleSetRole('admin')}
                        className="mono-text"
                    >
                        [ ADMIN ]
                    </Button>
                    <Button
                        variant={role === 'user' ? 'filled' : 'outline'}
                        color="gray"
                        size="xs"
                        onClick={() => handleSetRole('user')}
                        className="mono-text"
                    >
                        [ USER ]
                    </Button>
                </Group>
            </AppShell.Header>

            <AppShell.Navbar p="md" className="industrial-panel border-r border-[#222] gap-2 rounded-none">
                {navItems.filter(i => i.roles.includes(role)).map((item) => (
                    <NavLink
                        key={item.label}
                        label={<span className="font-semibold tracking-wide">{item.label}</span>}
                        leftSection={<item.icon size="1.1rem" stroke={1.5} />}
                        active={pathname === item.link}
                        onClick={() => router.push(item.link)}
                        variant="light"
                        color="blue"
                        className="nav-item mb-1"
                    />
                ))}

                <div className="mt-auto pt-4 border-t border-[#222]">
                    <Text size="xs" c="dimmed" className="mono-text opacity-50">v1.0.0-IND</Text>
                    <Text size="xs" c="blue.5" className="mono-text opacity-70">SYS.ONLINE</Text>
                </div>
            </AppShell.Navbar>

            <AppShell.Main>
                <div className="max-w-[1400px] mx-auto w-full h-full relative z-10 pt-4">
                    {children}
                </div>
            </AppShell.Main>
        </AppShell>
    );
}
