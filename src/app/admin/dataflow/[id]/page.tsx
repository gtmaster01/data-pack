'use client';

import { use, useEffect, useMemo } from 'react';
import { useStore, InputField } from '@/store/store';
import { useForm } from '@mantine/form';
import { TextInput, Switch, Button, Group, Title, Text, ActionIcon, Select, Divider, Tabs, CopyButton, Tooltip, TagsInput, Slider } from '@mantine/core';
import { IconTrash, IconPlus, IconArrowLeft, IconUser, IconApi, IconCopy, IconCheck, IconBolt, IconTag, IconTerminal2, IconSearch, IconArrowDown, IconEye, IconEyeOff, IconLock, IconPencil } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';

export default function DataflowWizard({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const isNew = resolvedParams.id === 'new';
    const router = useRouter();

    const addWorkflow = useStore((s) => s.addWorkflow);
    const updateWorkflow = useStore((s) => s.updateWorkflow);
    const fetchWorkflows = useStore((s) => s.fetchWorkflows);
    const existingWf = useStore((s) => s.workflows.find((w) => w.id === resolvedParams.id));

    useEffect(() => {
        fetchWorkflows();
    }, [fetchWorkflows]);

    const users = [
        { value: '1', label: 'admin (admin@datapack.internal)' },
    ];

    const form = useForm({
        initialValues: {
            name: '',
            description: '',
            active: true,
            inboundEnabled: true,
            triggerEnabled: true,
            inputs: [] as InputField[],
            apiPayloadJson: '',
            triggerMethod: 'POST',
            triggerUrl: '',
            triggerAuthHeader: '',
            triggerBody: '',
            triggerTimeout: 60,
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
                inboundEnabled: (existingWf as any).inboundEnabled !== false,
                triggerEnabled: (existingWf as any).triggerEnabled !== false,
                inputs: existingWf.inputs,
                ownerId: existingWf.ownerId ?? null,
                apiPayloadJson: existingWf.apiPayloadJson || '',
                triggerMethod: existingWf.triggerMethod || 'POST',
                triggerUrl: existingWf.triggerUrl || '',
                triggerAuthHeader: existingWf.triggerAuthHeader || '',
                triggerBody: existingWf.triggerBody || '',
                triggerTimeout: (existingWf as any).triggerTimeout ?? 60,
                tags: existingWf.tags || [],
            });
        }
    }, [isNew, existingWf]);

    const handleSubmit = async (values: typeof form.values) => {
        const wfData = {
            name: values.name,
            description: values.description,
            active: values.active,
            inboundEnabled: values.inboundEnabled,
            triggerEnabled: values.triggerEnabled,
            inputs: values.inputs,
            outputs: [] as { id: string; name: string; type: string }[],
            ownerId: values.ownerId || undefined,
            apiPayloadJson: values.apiPayloadJson,
            triggerMethod: values.triggerMethod,
            triggerUrl: values.triggerUrl,
            triggerAuthHeader: values.triggerAuthHeader,
            triggerBody: values.triggerBody,
            triggerTimeout: values.triggerTimeout,
            tags: values.tags,
        };

        if (isNew) {
            await addWorkflow(wfData);
        } else {
            await updateWorkflow(resolvedParams.id, wfData);
        }
        router.push('/admin/dataflow');
    };

    // Parameters section — only inputs with apiIncluded
    const apiParameters = useMemo(() => {
        const params: Record<string, any> = {};
        form.values.inputs.filter(i => i.apiIncluded !== false && i.name).forEach((input) => {
            const key = input.name;
            switch (input.type) {
                case 'boolean': params[key] = input.defaultValue === 'true'; break;
                case 'int': params[key] = parseInt(input.defaultValue) || 0; break;
                default: params[key] = input.defaultValue || ''; break;
            }
        });
        return params;
    }, [form.values.inputs]);

    // Full request envelope (fixed structure + editable parameters)
    const fullRequest = useMemo(() => {
        let customParams = apiParameters;
        if (form.values.apiPayloadJson) {
            try { customParams = JSON.parse(form.values.apiPayloadJson); } catch { /* keep default */ }
        }
        return {
            timestamp: new Date().toISOString(),
            pipeline: {
                id: existingWf?.id || '<workflow-id>',
                name: form.values.name || 'untitled',
                token: existingWf?.token || '<token>',
            },
            version: '1.0',
            parameters: customParams,
        };
    }, [apiParameters, form.values.apiPayloadJson, form.values.name, existingWf]);

    // Ingest curl
    const ingestCurl = useMemo(() => {
        const url = typeof window !== 'undefined' && existingWf?.token
            ? `${window.location.origin}/api/ingest/${existingWf.token}`
            : '<BASE_URL>/api/ingest/<TOKEN>';
        return `curl -X POST "${url}" \\\n  -H "Content-Type: application/json" \\\n  -d '${JSON.stringify(fullRequest, null, 2)}'`;
    }, [fullRequest, existingWf?.token]);

    const inputsFields = form.values.inputs.map((item, index) => {
        const mode = item.mode || 'editable';
        return (
        <div key={item.id} className={`industrial-panel p-4 flex flex-col gap-3 transition-opacity border-l-2 ${
            mode === 'hidden' ? 'opacity-35 border-l-[#333]' :
            mode === 'fixed' ? 'opacity-75 border-l-yellow-600' :
            'border-l-[#00add0]'
        }`}>
            <div className="flex items-end gap-4">
                <TextInput
                    label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Name</Text>}
                    placeholder="e.g. Country"
                    className="flex-1"
                    {...form.getInputProps(`inputs.${index}.name`)}
                />
                <Select
                    label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Type</Text>}
                    data={['boolean', 'int', 'string', 'select']}
                    className="w-[140px]"
                    value={item.type}
                    onChange={(val: any) => {
                        form.setFieldValue(`inputs.${index}.type`, val || 'string');
                        form.setFieldValue(`inputs.${index}.defaultValue`, '');
                        if (val !== 'select') form.setFieldValue(`inputs.${index}.options`, undefined);
                    }}
                />
                {item.type === 'boolean' ? (
                    <div className="flex-1 flex flex-col gap-1">
                        <Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Default</Text>
                        <Group gap={0}>
                            <Button
                                size="xs"
                                variant={item.defaultValue === 'true' ? 'filled' : 'outline'}
                                color={item.defaultValue === 'true' ? 'teal' : 'dark'}
                                onClick={() => form.setFieldValue(`inputs.${index}.defaultValue`, 'true')}
                                className="mono-text"
                                style={{ borderTopRightRadius: 0, borderBottomRightRadius: 0 }}
                            >
                                TRUE
                            </Button>
                            <Button
                                size="xs"
                                variant={item.defaultValue !== 'true' ? 'filled' : 'outline'}
                                color={item.defaultValue !== 'true' ? 'red' : 'dark'}
                                onClick={() => form.setFieldValue(`inputs.${index}.defaultValue`, 'false')}
                                className="mono-text"
                                style={{ borderTopLeftRadius: 0, borderBottomLeftRadius: 0 }}
                            >
                                FALSE
                            </Button>
                        </Group>
                    </div>
                ) : item.type === 'select' ? (
                    <>
                        <TagsInput
                            label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Options</Text>}
                            placeholder="Enter + napsat"
                            className="flex-1"
                            value={item.options || []}
                            onChange={(val) => {
                                form.setFieldValue(`inputs.${index}.options`, val);
                                if (item.defaultValue && !val.includes(item.defaultValue)) {
                                    form.setFieldValue(`inputs.${index}.defaultValue`, val[0] || '');
                                }
                            }}
                        />
                        {(item.options?.length ?? 0) > 0 && (
                            <Select
                                label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Default</Text>}
                                data={item.options || []}
                                className="w-[160px]"
                                value={item.defaultValue || null}
                                onChange={(val) => form.setFieldValue(`inputs.${index}.defaultValue`, val || '')}
                                placeholder="Pick default"
                                clearable
                            />
                        )}
                    </>
                ) : (
                    <TextInput
                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Default</Text>}
                        className="flex-1"
                        {...form.getInputProps(`inputs.${index}.defaultValue`)}
                    />
                )}
                <div className="flex items-center pb-1 gap-3">
                    <Switch
                        label={<Text size="xs" className="mono-text">MND</Text>}
                        {...form.getInputProps(`inputs.${index}.mandatory`, { type: 'checkbox' })}
                    />
                    <ActionIcon color="red" variant="outline" size="sm" onClick={() => form.removeListItem('inputs', index)}>
                        <IconTrash size="0.9rem" />
                    </ActionIcon>
                </div>
            </div>
            <div className="flex items-center gap-1 justify-between">
                <div className="flex items-center gap-1">
                    <Text size="xs" c="dimmed" className="mono-text mr-2">USER:</Text>
                    <Tooltip label="Uživatel vyplňuje" withArrow>
                        <ActionIcon
                            variant={mode === 'editable' ? 'filled' : 'outline'}
                            color={mode === 'editable' ? 'blue' : 'dark'}
                            size="xs"
                            onClick={() => form.setFieldValue(`inputs.${index}.mode`, 'editable')}
                        >
                            <IconPencil size="0.75rem" />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Fixní hodnota — uživatel vidí ale nemění" withArrow>
                        <ActionIcon
                            variant={mode === 'fixed' ? 'filled' : 'outline'}
                            color={mode === 'fixed' ? 'yellow' : 'dark'}
                            size="xs"
                            onClick={() => form.setFieldValue(`inputs.${index}.mode`, 'fixed')}
                        >
                            <IconLock size="0.75rem" />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label="Skryté — uživatel nevidí" withArrow>
                        <ActionIcon
                            variant={mode === 'hidden' ? 'filled' : 'outline'}
                            color={mode === 'hidden' ? 'dark' : 'dark'}
                            size="xs"
                            onClick={() => form.setFieldValue(`inputs.${index}.mode`, 'hidden')}
                        >
                            <IconEyeOff size="0.75rem" />
                        </ActionIcon>
                    </Tooltip>
                    <Text size="xs" c="dimmed" className="mono-text ml-2">
                        {mode === 'editable' ? 'EDITABLE' : mode === 'fixed' ? 'FIXED' : 'HIDDEN'}
                    </Text>
                </div>
                <Switch
                    label={<Text size="xs" className="mono-text" c={item.apiIncluded !== false ? 'teal.5' : 'dimmed'}>API</Text>}
                    checked={item.apiIncluded !== false}
                    onChange={(e) => form.setFieldValue(`inputs.${index}.apiIncluded`, e.currentTarget.checked)}
                    size="xs"
                    color="teal"
                />
            </div>
        </div>
        );
    });

    if (!isNew && !existingWf) {
        return <Text c="red" className="mono-text">ERR: WORKFLOW NOT FOUND</Text>;
    }

    const flowToken = existingWf?.token ?? '(will be generated on save)';
    const apiEndpoint = typeof window !== 'undefined' && existingWf?.token
        ? `${window.location.origin}/api/ingest/${existingWf.token}`
        : '(save pipeline first)';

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
                        <Divider color="dark.5" />
                        <Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Data Modes</Text>
                        <Switch
                            label="Inbound Endpoint"
                            description="External systems can POST data via token. Disable = data only via ad-hoc trigger."
                            color="teal"
                            {...form.getInputProps('inboundEnabled', { type: 'checkbox' })}
                            checked={form.values.inboundEnabled}
                        />
                        <Switch
                            label="Ad-hoc Trigger (Generate)"
                            description="Users can trigger data generation when none exists. Disable = inbound only."
                            color="orange"
                            {...form.getInputProps('triggerEnabled', { type: 'checkbox' })}
                            checked={form.values.triggerEnabled}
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
                        <Tabs.Tab value="api-settings" leftSection={<IconApi size="0.9rem" />} className="mono-text uppercase tracking-wider text-xs" disabled={!form.values.inboundEnabled} c={!form.values.inboundEnabled ? 'dark.3' : undefined}>
                            API Settings {!form.values.inboundEnabled && '(OFF)'}
                        </Tabs.Tab>
                        <Tabs.Tab value="trigger" leftSection={<IconBolt size="0.9rem" />} className="mono-text uppercase tracking-wider text-xs" disabled={!form.values.triggerEnabled} c={!form.values.triggerEnabled ? 'dark.3' : undefined}>
                            Trigger API {!form.values.triggerEnabled && '(OFF)'}
                        </Tabs.Tab>
                    </Tabs.List>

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
                                        form.insertListItem('inputs', { id: `in_${Date.now()}`, name: '', type: 'string', mandatory: false, defaultValue: '', mode: 'editable', apiIncluded: true })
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

                    <Tabs.Panel value="api-settings" pt="md">
                        <div className="flex flex-col gap-4">
                            {/* Endpoint + Token */}
                            <div className="industrial-panel p-6">
                                <Text size="xs" className="mono-text uppercase tracking-widest mb-4" c="blue.5">Inbound Endpoint</Text>
                                <Text size="sm" c="dimmed" mb="md">External systems POST data to this endpoint. Data is stored in DB.</Text>
                                <div className="flex flex-col gap-4">
                                    <TextInput
                                        label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">API Endpoint</Text>}
                                        value={apiEndpoint}
                                        readOnly
                                        styles={{ input: { cursor: 'default', opacity: 0.7 } }}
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

                            {/* Parameters — editable JSON */}
                            <div className="industrial-panel p-6">
                                <Group justify="space-between" mb="md">
                                    <div>
                                        <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">Parameters (editable)</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                            Libovolný JSON objekt — tato sekce se vloží do <span className="text-teal-400">parameters</span> v requestu. Pole s API toggle se doplní automaticky.
                                        </Text>
                                    </div>
                                    <Group gap="xs">
                                        <Button variant="outline" color="gray" size="xs" className="mono-text"
                                            onClick={() => form.setFieldValue('apiPayloadJson', '')}
                                        >
                                            Reset (auto z inputů)
                                        </Button>
                                        <CopyButton value={form.values.apiPayloadJson || JSON.stringify(apiParameters, null, 2)} timeout={2000}>
                                            {({ copied, copy }) => (
                                                <Tooltip label={copied ? 'Copied' : 'Copy'} withArrow>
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
                                        minHeight: '180px',
                                        outline: 'none',
                                        fontFamily: "'JetBrains Mono', monospace",
                                    }}
                                    value={form.values.apiPayloadJson || JSON.stringify(apiParameters, null, 2)}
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
                                                <Text size="xs" c="red.5" className="mono-text">INVALID JSON</Text>
                                            </Group>
                                        );
                                    }
                                })()}
                            </div>

                            {/* Full Request Preview */}
                            <div className="industrial-panel p-6">
                                <Group justify="space-between" mb="md">
                                    <div>
                                        <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">Full Request Preview</Text>
                                        <Text size="sm" c="dimmed" mt={4}>
                                            Fixní obálka + vaše parameters. Toto se pošle na ingest endpoint.
                                        </Text>
                                    </div>
                                    <CopyButton value={JSON.stringify(fullRequest, null, 2)} timeout={2000}>
                                        {({ copied, copy }) => (
                                            <ActionIcon color={copied ? 'teal' : 'gray'} variant="subtle" size="sm" onClick={copy}>
                                                {copied ? <IconCheck size="0.8rem" /> : <IconCopy size="0.8rem" />}
                                            </ActionIcon>
                                        )}
                                    </CopyButton>
                                </Group>
                                <pre
                                    className="mono-text text-[13px] leading-relaxed p-4 overflow-auto"
                                    style={{ background: '#060606', border: '1px solid #1c1c1c', borderRadius: '4px', maxHeight: '350px' }}
                                >
                                    <span className="text-gray-500">{'{\n'}</span>
                                    <span className="text-gray-400">{'  "timestamp": '}</span><span className="text-orange-300">{`"${fullRequest.timestamp}"`}</span><span className="text-gray-500">,</span>{'\n'}
                                    <span className="text-gray-400">{'  "pipeline": '}</span><span className="text-gray-500">{'{'}</span>{'\n'}
                                    <span className="text-gray-400">{'    "id": '}</span><span className="text-orange-300">{`"${fullRequest.pipeline.id}"`}</span><span className="text-gray-500">,</span>{'\n'}
                                    <span className="text-gray-400">{'    "name": '}</span><span className="text-orange-300">{`"${fullRequest.pipeline.name}"`}</span><span className="text-gray-500">,</span>{'\n'}
                                    <span className="text-gray-400">{'    "token": '}</span><span className="text-orange-300">{`"${fullRequest.pipeline.token}"`}</span>{'\n'}
                                    <span className="text-gray-500">{'  },\n'}</span>
                                    <span className="text-gray-400">{'  "version": '}</span><span className="text-orange-300">{`"${fullRequest.version}"`}</span><span className="text-gray-500">,</span>{'\n'}
                                    <span className="text-teal-400 font-bold">{'  "parameters": '}</span><span className="text-teal-300">{JSON.stringify(fullRequest.parameters, null, 4).split('\n').join('\n  ')}</span>{'\n'}
                                    <span className="text-gray-500">{'}'}</span>
                                </pre>
                            </div>

                            {/* cURL */}
                            <div className="industrial-panel p-6">
                                <Group justify="space-between" mb="sm">
                                    <Group gap="xs">
                                        <IconTerminal2 size="1rem" color="#00add0" />
                                        <Text size="xs" className="mono-text uppercase tracking-widest" c="blue.5">cURL</Text>
                                    </Group>
                                    <CopyButton value={ingestCurl} timeout={2000}>
                                        {({ copied, copy }) => (
                                            <ActionIcon color={copied ? 'teal' : 'gray'} variant="subtle" size="sm" onClick={copy}>
                                                {copied ? <IconCheck size="0.8rem" /> : <IconCopy size="0.8rem" />}
                                            </ActionIcon>
                                        )}
                                    </CopyButton>
                                </Group>
                                <pre
                                    className="mono-text text-[13px] leading-relaxed p-4 overflow-auto text-emerald-300"
                                    style={{ background: '#060606', border: '1px solid #1c1c1c', borderRadius: '4px' }}
                                >
                                    {ingestCurl}
                                </pre>
                            </div>
                        </div>
                    </Tabs.Panel>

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
                                            form.values.inputs.filter((input: any) => (input.mode || 'editable') !== 'hidden').forEach((input: any) => {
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
                                        <Group justify="space-between" mb={6}>
                                            <Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">Timeout</Text>
                                            <Text size="xs" className="mono-text" c="blue.5">
                                                {form.values.triggerTimeout >= 60
                                                    ? `${Math.floor(form.values.triggerTimeout / 60)}m ${form.values.triggerTimeout % 60 ? form.values.triggerTimeout % 60 + 's' : ''}`
                                                    : `${form.values.triggerTimeout}s`
                                                }
                                            </Text>
                                        </Group>
                                        <Slider
                                            min={5}
                                            max={900}
                                            step={5}
                                            value={form.values.triggerTimeout}
                                            onChange={(val) => form.setFieldValue('triggerTimeout', val)}
                                            color="blue"
                                            marks={[
                                                { value: 30, label: '30s' },
                                                { value: 120, label: '2m' },
                                                { value: 300, label: '5m' },
                                                { value: 600, label: '10m' },
                                                { value: 900, label: '15m' },
                                            ]}
                                            styles={{ markLabel: { fontSize: 10, color: '#555', fontFamily: "'JetBrains Mono', monospace" } }}
                                        />
                                    </div>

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
