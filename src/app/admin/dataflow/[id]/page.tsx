'use client';

import { use, useEffect, useMemo } from 'react';
import { useMockStore, InputField } from '@/store/mockStore';
import { useForm } from '@mantine/form';
import { TextInput, Switch, Button, Group, Title, Text, ActionIcon, Select, Divider, Tabs, CopyButton, Tooltip } from '@mantine/core';
import { IconTrash, IconPlus, IconArrowLeft, IconUser, IconApi, IconCopy, IconCheck, IconBolt, IconTag, IconPalette } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';

export default function DataflowWizard({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const isNew = resolvedParams.id === 'new';
    const router = useRouter();

    const addWorkflow = useMockStore((s: any) => s.addWorkflow);
    const updateWorkflow = useMockStore((s: any) => s.updateWorkflow);
    const existingWf = useMockStore((s: any) => s.workflows.find((w: any) => w.id === resolvedParams.id));

    const users = [
        { value: '1', label: 'Alice Admin (alice@datapack.internal)' },
        { value: '2', label: 'Bob Data (bob@datapack.internal)' },
        { value: '3', label: 'Charlie Ops (charlie@datapack.internal)' },
    ];

    const form = useForm({
        initialValues: {
            name: '',
            description: '',
            active: true,
            inputs: [] as InputField[],
            apiPayloadJson: '',
            triggerMethod: 'POST',
            triggerUrl: '',
            triggerAuthHeader: '',
            triggerBody: '',
            ownerId: null as number | null,
            tags: [] as { label: string; color: string }[],
        },
        validate: {
            name: (value) => (value.length < 3 ? 'Name must have at least 3 characters' : null),
        },
    });

    useEffect(() => {
        if (!isNew && existingWf) {
            form.setValues({
                name: existingWf.name,
                description: existingWf.description,
                active: existingWf.active,
                inputs: existingWf.inputs,
                ownerId: existingWf.ownerId ?? null,
                apiPayloadJson: existingWf.apiPayloadJson || '',
                triggerMethod: existingWf.triggerMethod || 'POST',
                triggerUrl: existingWf.triggerUrl || '',
                triggerAuthHeader: existingWf.triggerAuthHeader || '',
                triggerBody: existingWf.triggerBody || '',
                tags: existingWf.tags || [],
            });
        }
    }, [isNew, existingWf]);

    const handleSubmit = (values: typeof form.values) => {
        const wfData = {
            name: values.name,
            description: values.description,
            active: values.active,
            inputs: values.inputs,
            ownerId: values.ownerId || undefined,
            apiPayloadJson: values.apiPayloadJson,
            triggerMethod: values.triggerMethod,
            triggerUrl: values.triggerUrl,
            triggerAuthHeader: values.triggerAuthHeader,
            triggerBody: values.triggerBody,
            tags: values.tags,
        };

        if (isNew) {
            addWorkflow({
                id: `wf_${Date.now()}`,
                ...wfData,
                outputs: [],
                readyDataCount: 0,
                durationMs: 30000,
                lastRun: null,
            });
        } else {
            updateWorkflow(resolvedParams.id, wfData);
        }
        router.push('/admin/dataflow');
    };

    // Generate API payload preview from user settings inputs
    const apiPayload = useMemo(() => {
        const userFields: Record<string, any> = {};
        form.values.inputs.forEach((input) => {
            const key = input.name || `field_${input.id}`;
            switch (input.type) {
                case 'boolean':
                    userFields[key] = input.defaultValue === 'true';
                    break;
                case 'int':
                    userFields[key] = parseInt(input.defaultValue) || 0;
                    break;
                default:
                    userFields[key] = input.defaultValue || '';
            }
        });

        return {
            meta: {
                requestId: 'auto-generated-uuid',
                timestamp: new Date().toISOString(),
                pipeline: form.values.name || 'untitled',
                version: '1.0',
            },
            context: {
                userId: 'auto:current-user-id',
                environment: 'ACC',
                locale: 'cs-CZ',
            },
            parameters: userFields,
            options: {
                async: true,
                callbackUrl: null,
                ttl: 3600,
            },
        };
    }, [form.values.inputs, form.values.name]);

    const inputsFields = form.values.inputs.map((item, index) => (
        <div key={item.id} className="industrial-panel p-4 flex items-end gap-4">
            <TextInput
                label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Name</Text>}
                placeholder="e.g. Country"
                className="flex-1"
                {...form.getInputProps(`inputs.${index}.name`)}
            />
            <Select
                label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Type</Text>}
                data={['boolean', 'int', 'string']}
                className="w-[140px]"
                {...form.getInputProps(`inputs.${index}.type`)}
            />
            <TextInput
                label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Default</Text>}
                className="flex-1"
                {...form.getInputProps(`inputs.${index}.defaultValue`)}
            />
            <div className="flex items-center pb-1 gap-4">
                <Switch
                    label={<Text size="xs" className="mono-text">MND</Text>}
                    {...form.getInputProps(`inputs.${index}.mandatory`, { type: 'checkbox' })}
                />
                <ActionIcon color="red" variant="outline" size="sm" onClick={() => form.removeListItem('inputs', index)}>
                    <IconTrash size="0.9rem" />
                </ActionIcon>
            </div>
        </div>
    ));

    if (!isNew && !existingWf) {
        return <Text c="red" className="mono-text">ERR: WORKFLOW NOT FOUND</Text>;
    }

    const flowToken = `dpk_${typeof window !== 'undefined' ? btoa(resolvedParams.id).replace(/=/g, '') : 'xxx'}_${resolvedParams.id.replace(/[^a-z0-9]/gi, '').slice(0, 8)}_live`;
    const apiEndpoint = typeof window !== 'undefined' ? `${window.location.origin}/api/pipeline/${resolvedParams.id}` : '';

    return (
        <div className="max-w-5xl mx-auto pb-10">
            <Group mb="xl">
                <ActionIcon variant="outline" color="gray" size="sm" onClick={() => router.back()}>
                    <IconArrowLeft size="1rem" />
                </ActionIcon>
                <div>
                    <Text size="xs" c="dimmed" className="mono-text uppercase tracking-[0.2em]">
                        {isNew ? 'Pipeline Registration' : 'Pipeline Configuration'}
                    </Text>
                    <Title order={2} c="white">{isNew ? 'Create New Dataflow' : 'Edit Dataflow'}</Title>
                </div>
            </Group>

            <form onSubmit={form.onSubmit(handleSubmit)} className="flex flex-col gap-6">
                {/* General Information */}
                <div className="industrial-panel p-6">
                    <Text size="xs" className="mono-text uppercase tracking-widest mb-4" c="blue.5">General Information</Text>
                    <div className="flex flex-col gap-4">
                        <TextInput
                            withAsterisk
                            label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Pipeline Name</Text>}
                            placeholder="Nightly Sales Aggregator"
                            {...form.getInputProps('name')}
                        />
                        <TextInput
                            label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Description</Text>}
                            placeholder="What does it produce?"
                            {...form.getInputProps('description')}
                        />
                        <Switch
                            label="Enable Pipeline"
                            description="Users can request this workflow when enabled."
                            {...form.getInputProps('active', { type: 'checkbox' })}
                            checked={form.values.active}
                        />
                        <Select
                            label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Workflow Owner</Text>}
                            placeholder="Select user responsible for this flow"
                            data={users}
                            searchable
                            clearable
                            {...form.getInputProps('ownerId')}
                            value={form.values.ownerId?.toString() || null}
                            onChange={(val) => form.setFieldValue('ownerId', val ? parseInt(val) : null)}
                        />
                    </div>
                </div>

                {/* Tag Management */}
                <div className="industrial-panel p-6">
                    <Group justify="space-between" mb="md">
                        <Group gap="xs">
                            <IconTag size="1.2rem" color="var(--mantine-primary-color-5)" />
                            <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">Workflow Tags</Text>
                        </Group>
                        <Button
                            variant="outline"
                            color="blue"
                            size="xs"
                            leftSection={<IconPlus size="0.8rem" />}
                            className="mono-text"
                            onClick={() =>
                                form.insertListItem('tags', { label: '', color: 'blue' })
                            }
                        >
                            + TAG
                        </Button>
                    </Group>

                    {form.values.tags.length > 0 ? (
                        <div className="flex flex-col gap-3">
                            {form.values.tags.map((_, index) => (
                                <div key={index} className="industrial-panel p-4 flex items-end gap-4 border border-[#1a1a1a]">
                                    <TextInput
                                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Label</Text>}
                                        placeholder="e.g. CORE"
                                        className="flex-1"
                                        {...form.getInputProps(`tags.${index}.label`)}
                                    />
                                    <Select
                                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Color</Text>}
                                        data={['blue', 'cyan', 'grape', 'indigo', 'lime', 'orange', 'pink', 'red', 'teal', 'violet', 'yellow', 'gray']}
                                        className="w-[140px]"
                                        {...form.getInputProps(`tags.${index}.color`)}
                                    />
                                    <ActionIcon color="red" variant="outline" size="sm" onClick={() => form.removeListItem('tags', index)} mb={5}>
                                        <IconTrash size="0.9rem" />
                                    </ActionIcon>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <Text c="dimmed" size="sm" className="mono-text py-4 text-center border border-dashed border-[#333]">
                            NO TAGS DEFINED
                        </Text>
                    )}
                </div>

                {/* Tabs */}
                <Tabs defaultValue="user-settings" variant="outline" color="blue">
                    <Tabs.List className="border-b border-[#222]">
                        <Tabs.Tab value="user-settings" leftSection={<IconUser size="0.9rem" />} className="mono-text uppercase tracking-wider text-xs">
                            User Settings
                        </Tabs.Tab>
                        <Tabs.Tab value="api-settings" leftSection={<IconApi size="0.9rem" />} className="mono-text uppercase tracking-wider text-xs">
                            API Settings
                        </Tabs.Tab>
                        <Tabs.Tab value="trigger" leftSection={<IconBolt size="0.9rem" />} className="mono-text uppercase tracking-wider text-xs">
                            Trigger API
                        </Tabs.Tab>
                    </Tabs.List>

                    {/* ── User Settings Tab ── */}
                    <Tabs.Panel value="user-settings" pt="md">
                        <div className="industrial-panel p-6">
                            <Group justify="space-between" mb="md">
                                <div>
                                    <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">User Input Fields</Text>
                                    <Text size="sm" c="dimmed" mt={4}>Define what users will see and fill in on the dashboard</Text>
                                </div>
                                <Button
                                    variant="outline"
                                    color="blue"
                                    size="xs"
                                    leftSection={<IconPlus size="0.8rem" />}
                                    className="mono-text"
                                    onClick={() =>
                                        form.insertListItem('inputs', { id: `in_${Date.now()}`, name: '', type: 'string', mandatory: false, defaultValue: '' })
                                    }
                                >
                                    + INPUT
                                </Button>
                            </Group>
                            {inputsFields.length > 0 ? (
                                <div className="flex flex-col gap-3">{inputsFields}</div>
                            ) : (
                                <Text c="dimmed" size="sm" className="mono-text py-4 text-center border border-dashed border-[#333]">
                                    NO INPUTS DEFINED — ADD FIELDS USERS WILL CONFIGURE
                                </Text>
                            )}
                        </div>
                    </Tabs.Panel>

                    {/* ── API Settings Tab ── */}
                    <Tabs.Panel value="api-settings" pt="md">
                        <div className="flex flex-col gap-4">
                            <div className="industrial-panel p-6">
                                <Text size="xs" className="mono-text uppercase tracking-widest mb-4" c="blue.5">Inbound Endpoint</Text>
                                <Text size="sm" c="dimmed" mb="md">External systems POST data to this endpoint. Data is stored in our DB and available on the platform.</Text>
                                <div className="flex flex-col gap-4">
                                    <TextInput
                                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">API Endpoint</Text>}
                                        value={apiEndpoint}
                                        readOnly
                                        styles={{ input: { cursor: 'default', opacity: 0.7 } }}
                                        description="Auto-detected from current backend"
                                        rightSection={
                                            <CopyButton value={apiEndpoint} timeout={2000}>
                                                {({ copied, copy }) => (
                                                    <Tooltip label={copied ? 'Copied' : 'Copy URL'} withArrow>
                                                        <ActionIcon color={copied ? 'teal' : 'gray'} variant="subtle" size="sm" onClick={copy}>
                                                            {copied ? <IconCheck size="0.8rem" /> : <IconCopy size="0.8rem" />}
                                                        </ActionIcon>
                                                    </Tooltip>
                                                )}
                                            </CopyButton>
                                        }
                                    />
                                    <TextInput
                                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Flow Token</Text>}
                                        value={flowToken}
                                        readOnly
                                        styles={{ input: { cursor: 'default', opacity: 0.7, fontFamily: "'JetBrains Mono', monospace" } }}
                                        description="Static token bound to this pipeline"
                                        rightSection={
                                            <CopyButton value={flowToken} timeout={2000}>
                                                {({ copied, copy }) => (
                                                    <Tooltip label={copied ? 'Copied' : 'Copy Token'} withArrow>
                                                        <ActionIcon color={copied ? 'teal' : 'gray'} variant="subtle" size="sm" onClick={copy}>
                                                            {copied ? <IconCheck size="0.8rem" /> : <IconCopy size="0.8rem" />}
                                                        </ActionIcon>
                                                    </Tooltip>
                                                )}
                                            </CopyButton>
                                        }
                                    />
                                </div>
                            </div>

                            <div className="industrial-panel p-6">
                                <Group justify="space-between" mb="md">
                                    <div>
                                        <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">Request Payload (JSON)</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                            Edit the JSON body that external systems send to our API.
                                        </Text>
                                    </div>
                                    <Group gap="xs">
                                        <Button variant="outline" color="gray" size="xs" className="mono-text"
                                            onClick={() => form.setFieldValue('apiPayloadJson', JSON.stringify(apiPayload, null, 2))}
                                        >
                                            Reset to Default
                                        </Button>
                                        <CopyButton value={form.values.apiPayloadJson || JSON.stringify(apiPayload, null, 2)} timeout={2000}>
                                            {({ copied, copy }) => (
                                                <Tooltip label={copied ? 'Copied' : 'Copy JSON'} withArrow>
                                                    <ActionIcon color={copied ? 'teal' : 'blue'} variant="outline" size="sm" onClick={copy}>
                                                        {copied ? <IconCheck size="0.9rem" /> : <IconCopy size="0.9rem" />}
                                                    </ActionIcon>
                                                </Tooltip>
                                            )}
                                        </CopyButton>
                                    </Group>
                                </Group>

                                <textarea
                                    className="mono-text text-sm leading-relaxed w-full p-4 resize-y"
                                    style={{
                                        background: '#060606',
                                        border: '1px solid #1c1c1c',
                                        borderRadius: '4px',
                                        color: '#e0e0e0',
                                        minHeight: '350px',
                                        outline: 'none',
                                        fontFamily: "'JetBrains Mono', monospace",
                                    }}
                                    value={form.values.apiPayloadJson || JSON.stringify(apiPayload, null, 2)}
                                    onChange={(e) => form.setFieldValue('apiPayloadJson', e.target.value)}
                                    onFocus={(e) => { e.target.style.borderColor = '#00add0'; e.target.style.boxShadow = '0 0 15px rgba(0,173,208,0.1)'; }}
                                    onBlur={(e) => { e.target.style.borderColor = '#1c1c1c'; e.target.style.boxShadow = 'none'; }}
                                    spellCheck={false}
                                />

                                {form.values.apiPayloadJson && (() => {
                                    try {
                                        JSON.parse(form.values.apiPayloadJson);
                                        return (
                                            <Group gap="xs" mt="xs">
                                                <IconCheck size="0.8rem" color="#00add0" />
                                                <Text size="xs" c="blue.5" className="mono-text">VALID JSON</Text>
                                            </Group>
                                        );
                                    } catch {
                                        return (
                                            <Group gap="xs" mt="xs">
                                                <Text size="xs" c="red.5" className="mono-text">⚠ INVALID JSON — CHECK SYNTAX</Text>
                                            </Group>
                                        );
                                    }
                                })()}
                            </div>
                        </div>
                    </Tabs.Panel>

                    {/* ── Trigger Tab ── */}
                    <Tabs.Panel value="trigger" pt="md">
                        <div className="flex flex-col gap-4">
                            <div className="industrial-panel p-6">
                                <Group justify="space-between" mb="md">
                                    <div>
                                        <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">Trigger API Configuration</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                            When requested data doesn&apos;t exist in our database, the system will call this external API to trigger generation.
                                        </Text>
                                    </div>
                                    <Button
                                        variant="outline"
                                        color="blue"
                                        size="xs"
                                        className="mono-text"
                                        onClick={() => {
                                            const placeholders: Record<string, string> = {};
                                            form.values.inputs.forEach((input: any) => {
                                                const key = input.name || `field_${input.id}`;
                                                placeholders[key] = `{{${key}}}`;
                                            });
                                            const body = {
                                                ref: "main",
                                                inputs: placeholders
                                            };
                                            form.setFieldValue('triggerBody', JSON.stringify(body, null, 2));
                                        }}
                                    >
                                        Auto-generate from Inputs
                                    </Button>
                                </Group>

                                <div className="flex flex-col gap-4">
                                    <div className="flex gap-3">
                                        <Select
                                            label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Method</Text>}
                                            data={['POST', 'GET', 'PUT', 'PATCH']}
                                            className="w-[130px]"
                                            {...form.getInputProps('triggerMethod')}
                                        />
                                        <TextInput
                                            label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">URL</Text>}
                                            placeholder="https://api.github.com/repos/owner/repo/actions/workflows/generate.yml/dispatches"
                                            className="flex-1"
                                            {...form.getInputProps('triggerUrl')}
                                        />
                                    </div>

                                    <TextInput
                                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Authorization Header</Text>}
                                        placeholder="Bearer ghp_xxxxxxxxxxxx"
                                        {...form.getInputProps('triggerAuthHeader')}
                                    />

                                    <div>
                                        <Group justify="space-between" mb="xs">
                                            <Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Request Body (JSON)</Text>
                                            <Tooltip label="Use {{variable_name}} to map values from User Settings" withArrow>
                                                <Text size="xs" c="dimmed" style={{ cursor: 'help' }} className="mono-text">HELP: Placeholder Syntax</Text>
                                            </Tooltip>
                                        </Group>
                                        <textarea
                                            className="mono-text text-sm leading-relaxed w-full p-4 resize-y"
                                            style={{
                                                background: '#060606',
                                                border: '1px solid #1c1c1c',
                                                borderRadius: '4px',
                                                color: '#e0e0e0',
                                                minHeight: '180px',
                                                outline: 'none',
                                                fontFamily: "'JetBrains Mono', monospace",
                                            }}
                                            value={form.values.triggerBody}
                                            onChange={(e) => form.setFieldValue('triggerBody', e.target.value)}
                                            onFocus={(e) => { e.target.style.borderColor = '#00add0'; e.target.style.boxShadow = '0 0 15px rgba(0,173,208,0.1)'; }}
                                            onBlur={(e) => { e.target.style.borderColor = '#1c1c1c'; e.target.style.boxShadow = 'none'; }}
                                            placeholder={'{\n  "ref": "main",\n  "inputs": {\n    "environment": "ACC",\n    "country": "CZ"\n  }\n}'}
                                            spellCheck={false}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="industrial-panel p-6">
                                <Group justify="space-between" mb="md">
                                    <div>
                                        <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">Generated cURL</Text>
                                        <Text size="sm" c="dimmed" mt={4}>This is the command the system will execute when data is missing</Text>
                                    </div>
                                    <CopyButton
                                        value={`curl -X ${form.values.triggerMethod || 'POST'} "${form.values.triggerUrl || '<url>'}" \\\n  -H "Authorization: ${form.values.triggerAuthHeader || '<token>'}" \\\n  -H "Content-Type: application/json" \\\n  -d '${form.values.triggerBody || '{}'}'`}
                                        timeout={2000}
                                    >
                                        {({ copied, copy }) => (
                                            <Tooltip label={copied ? 'Copied' : 'Copy cURL'} withArrow>
                                                <ActionIcon color={copied ? 'teal' : 'gray'} variant="subtle" size="sm" onClick={copy}>
                                                    {copied ? <IconCheck size="0.8rem" /> : <IconCopy size="0.8rem" />}
                                                </ActionIcon>
                                            </Tooltip>
                                        )}
                                    </CopyButton>
                                </Group>
                                <pre
                                    className="mono-text text-xs leading-relaxed p-4 overflow-auto"
                                    style={{ background: '#060606', border: '1px solid #1c1c1c', borderRadius: '4px', color: '#e0e0e0' }}
                                >
                                    {`curl -X ${form.values.triggerMethod || 'POST'} "${form.values.triggerUrl || '<url>'}" \\
  -H "Authorization: ${form.values.triggerAuthHeader || '<token>'}" \\
  -H "Content-Type: application/json" \\
  -d '${form.values.triggerBody || '{}'}'`}
                                </pre>
                            </div>
                        </div>
                    </Tabs.Panel>
                </Tabs>

                <Divider color="dark.4" />

                <Group justify="flex-end">
                    <Button variant="outline" color="gray" onClick={() => router.back()} className="mono-text">Cancel</Button>
                    <Button type="submit" color="blue" variant="filled" className="mono-text uppercase tracking-wider">Save Pipeline</Button>
                </Group>
            </form>
        </div>
    );
}
