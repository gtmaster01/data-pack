'use client';

import { use, useState, useEffect } from 'react';
import { useMockStore, DataItem } from '@/store/mockStore';
import { useForm } from '@mantine/form';
import { Title, Text, Group, Button, ActionIcon, Progress, TextInput, Switch, Divider, Tooltip, CopyButton, SegmentedControl, Table, Box, Badge } from '@mantine/core';
import { IconArrowLeft, IconDatabaseSearch, IconDatabaseMinus, IconLock, IconCheck, IconAlertTriangle, IconCopy, IconApi, IconEye, IconCode } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';

// Recursive component to render arbitrary JSON data structures
const DataNode = ({ data, label, depth = 0 }: { data: any, label?: string, depth?: number }) => {
    if (data === null) return null;

    const isObject = typeof data === 'object' && !Array.isArray(data);
    const isArray = Array.isArray(data);

    if (isObject || isArray) {
        return (
            <Box mb={depth === 0 ? "xl" : "md"} ml={depth > 0 ? "md" : 0} className={depth > 0 ? "border-l border-[#222] pl-4" : ""}>
                {label && (
                    <Text size="sm" fw={700} c="white" mb="sm" className="mono-text uppercase tracking-wider">
                        {label}
                    </Text>
                )}
                <div className="flex flex-col gap-4">
                    {Object.entries(data).map(([key, value]) => (
                        <DataNode key={key} data={value} label={key} depth={depth + 1} />
                    ))}
                </div>
            </Box>
        );
    }

    // Primitive values
    return (
        <Group justify="space-between" className="border-b border-[#222]/50 pb-2">
            <Text size="xs" fw={700} c="dimmed" className="mono-text uppercase break-all max-w-[40%]">
                {label}:
            </Text>
            <div className="flex-1 flex justify-end">
                {typeof data === 'boolean' ? (
                    <Badge color={data ? "teal" : "red"} variant="outline" size="sm" radius="xs" className="mono-text">
                        {data ? "TRUE" : "FALSE"}
                    </Badge>
                ) : typeof data === 'number' ? (
                    <Text size="sm" c="orange.3" className="mono-text">{data}</Text>
                ) : (
                    <Text size="sm" c="blue.3" className="mono-text text-right break-all">{String(data)}</Text>
                )}
            </div>
        </Group>
    );
};

export default function ExecuteDataflow({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const router = useRouter();

    const workflows = useMockStore((s: any) => s.workflows);
    const dataItems = useMockStore((s: any) => s.dataItems);
    const consumeData = useMockStore((s: any) => s.consumeData);
    const generateData = useMockStore((s: any) => s.generateData);
    const getFullWorkflowConfig = useMockStore((s: any) => s.getFullWorkflowConfig);

    const wf = workflows.find((w: any) => w.id === resolvedParams.id);

    const [searchResult, setSearchResult] = useState<DataItem | null>(null);
    const [hasSearched, setHasSearched] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [progress, setProgress] = useState(0);
    const [confirmDestroy, setConfirmDestroy] = useState(false);
    const [retrievedData, setRetrievedData] = useState<any>(null);
    const [retrievalMethod, setRetrievalMethod] = useState<'lock' | 'destroy' | null>(null);
    const [viewMode, setViewMode] = useState<string>('visual');

    const initialValues = wf?.inputs.reduce((acc: Record<string, any>, input: any) => {
        acc[input.name] = input.type === 'boolean' ? input.defaultValue === 'true' : input.defaultValue || '';
        return acc;
    }, {} as Record<string, any>) || {};

    const form = useForm({ initialValues });

    const handleSearch = (values: typeof form.values) => {
        setHasSearched(true);
        setSearchResult(null);
        setConfirmDestroy(false);

        const match = dataItems.find((d: any) => {
            if (d.workflowId !== wf?.id) return false;
            if (d.lockedUntil && new Date(d.lockedUntil) > new Date()) return false;
            const valKeys = Object.keys(values);
            for (const k of valKeys) {
                if (d.variant[k] !== String((values as any)[k])) return false;
            }
            return true;
        });

        if (match) {
            setSearchResult(match);
        } else {
            setGenerating(true);
            setProgress(0);
        }
    };

    useEffect(() => {
        if (generating) {
            const interval = setInterval(() => {
                setProgress(p => {
                    if (p >= 100) {
                        clearInterval(interval);
                        setTimeout(() => {
                            if (wf) generateData(wf.id, form.values as Record<string, string>);
                            setGenerating(false);
                            const newMatches = useMockStore.getState().dataItems.filter(d => d.workflowId === wf?.id && !d.lockedUntil);
                            setSearchResult(newMatches[newMatches.length - 1] || null);
                        }, 500);
                        return 100;
                    }
                    return p + Math.random() * 18;
                });
            }, 400);
            return () => clearInterval(interval);
        }
    }, [generating, wf, form.values, generateData]);

    const handleRetrieve = (destroy: boolean) => {
        if (!searchResult) return;

        // Get the full config from store (honors custom JSON settings)
        const fullConfig = getFullWorkflowConfig(wf.id);
        let finalPayload = JSON.parse(JSON.stringify(fullConfig.parsedApiPayload));

        // Recursive function to inject form values into the JSON template
        const injectValues = (obj: any) => {
            if (!obj || typeof obj !== 'object') return;

            // Check if this object has keys that match any of our workflow inputs
            wf.inputs.forEach((input: any) => {
                if (Object.prototype.hasOwnProperty.call(obj, input.name)) {
                    obj[input.name] = (form.values as any)[input.name];
                }
            });

            // Special handling for nested parameters object if it exists but hasn't been filled
            if (obj.parameters && typeof obj.parameters === 'object') {
                wf.inputs.forEach((input: any) => {
                    if (Object.prototype.hasOwnProperty.call(obj.parameters, input.name)) {
                        obj.parameters[input.name] = (form.values as any)[input.name];
                    }
                });
            }

            // Recurse into all properties
            Object.keys(obj).forEach(key => {
                if (typeof obj[key] === 'object') injectValues(obj[key]);
            });
        };

        // Fallback for default structure if somehow fullConfig is empty
        if (!finalPayload || Object.keys(finalPayload).length === 0) {
            const parameters: Record<string, any> = {};
            wf.inputs.forEach((input: any) => {
                parameters[input.name] = (form.values as any)[input.name];
            });
            finalPayload = {
                meta: { requestId: 'auto', timestamp: new Date().toISOString(), pipeline: wf.name, version: "1.0" },
                context: { userId: "auto:current-user-id", environment: "ACC", locale: "cs-CZ" },
                parameters,
                options: { async: true, callbackUrl: null, ttl: 3600 }
            };
        } else {
            injectValues(finalPayload);
        }

        // Final polish for meta fields if they exist in the template
        if (finalPayload.meta && typeof finalPayload.meta === 'object') {
            finalPayload.meta.timestamp = new Date().toISOString();
            if (!finalPayload.meta.requestId || finalPayload.meta.requestId === 'auto') {
                finalPayload.meta.requestId = `auto-${Math.random().toString(36).substring(2, 11)}`;
            }
        }

        consumeData(searchResult.id, destroy);
        setRetrievedData(finalPayload);
        setRetrievalMethod(destroy ? 'destroy' : 'lock');
        setConfirmDestroy(false);
    };

    if (!wf) return <Text c="red" className="mono-text">ERR: WORKFLOW NOT FOUND</Text>;

    const availableCount = dataItems.filter((d: any) => d.workflowId === wf.id && (!d.lockedUntil || new Date(d.lockedUntil) < new Date())).length;

    return (
        <div className="max-w-3xl mx-auto pb-10">
            <Group mb="xl">
                <ActionIcon variant="outline" color="gray" size="sm" onClick={() => router.back()}>
                    <IconArrowLeft size="1rem" />
                </ActionIcon>
                <div>
                    <Text size="xs" c="dimmed" className="mono-text uppercase tracking-[0.2em]">Data Retrieval Interface</Text>
                    <Title order={2} c="white">{wf.name}</Title>
                </div>
            </Group>

            {!retrievedData && (
                <>
                    {/* Available Data Indicator */}
                    <div className="industrial-panel p-4 mb-6 flex items-center justify-between">
                        <Text size="sm" c="dimmed" className="mono-text uppercase tracking-widest">Available Units</Text>
                        <Text size="xl" fw={700} c="blue.5" className="mono-text">{availableCount}</Text>
                    </div>

                    {/* Configuration Form */}
                    <div className="industrial-panel p-6 mb-6">
                        <Text size="xs" className="mono-text uppercase tracking-widest mb-4" c="blue.5">Configuration Variables</Text>
                        <form onSubmit={form.onSubmit(handleSearch)} className="flex flex-col gap-4">
                            {wf.inputs.length === 0 ? (
                                <Text c="dimmed" size="sm" className="mono-text">NO CONFIGURATION REQUIRED — DEFAULT DATASET</Text>
                            ) : (
                                wf.inputs.map((input: any) => {
                                    if (input.type === 'boolean') {
                                        return <Switch key={input.id} label={input.name} description={input.mandatory ? "Required" : "Optional"} {...form.getInputProps(input.name, { type: 'checkbox' })} />;
                                    }
                                    if (input.type === 'int') {
                                        return <TextInput key={input.id} type="number" label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">{input.name}</Text>} required={input.mandatory} {...form.getInputProps(input.name)} />;
                                    }
                                    return <TextInput key={input.id} label={<Text size="xs" className="mono-text uppercase tracking-widest" c="dimmed">{input.name}</Text>} required={input.mandatory} {...form.getInputProps(input.name)} />;
                                })
                            )}

                            <Button
                                type="submit"
                                color="blue"
                                variant="outline"
                                mt="md"
                                leftSection={<IconDatabaseSearch size="1.2rem" />}
                                loading={generating}
                                className="mono-text uppercase tracking-wider"
                            >
                                Check Availability
                            </Button>
                        </form>
                    </div>

                    {/* Generating Indicator */}
                    {generating && (
                        <div className="industrial-panel-active p-6 mb-6">
                            <Text size="xs" className="mono-text uppercase tracking-widest mb-2" c="blue.5">Generating Data</Text>
                            <Text size="sm" c="dimmed" mb="md">
                                No pre-computed data matching this configuration. Scheduler is generating now...
                            </Text>
                            <Progress value={progress} color="blue" size="lg" radius={0} animated />
                            <Text size="xs" c="dimmed" className="mono-text mt-2 text-right">{Math.min(Math.round(progress), 100)}%</Text>
                        </div>
                    )}
                </>
            )}

            {/* Result */}
            {hasSearched && !generating && searchResult && !retrievedData && (
                <div className="industrial-panel p-6 border-l-4 border-l-[#00add0]">
                    <Group mb="md" gap="sm">
                        <IconCheck size="1.2rem" color="#00add0" />
                        <Text fw={700} c="white" className="mono-text uppercase tracking-widest">Data Ready</Text>
                    </Group>
                    <Text size="sm" c="dimmed" mb="md">
                        Dataset matching your criteria found. Choose retrieval method carefully.
                    </Text>

                    {/* API Signature Section - Hiddne as per request */}
                    <div className="bg-[#0a0a0a] border border-[#222] p-4 mb-6 relative group border-dashed opacity-50">
                        <Group gap="xs">
                            <IconLock size="0.9rem" color="#00add0" />
                            <Text size="xs" fw={700} className="mono-text uppercase tracking-widest" c="dimmed">Payload Encrypted / Pending Selection</Text>
                        </Group>
                    </div>

                    <Divider color="dark.4" mb="lg" />

                    {/* Non-destructive */}
                    <Button
                        fullWidth
                        variant="outline"
                        color="gray"
                        leftSection={<IconLock size="1rem" />}
                        onClick={() => handleRetrieve(false)}
                        className="mono-text uppercase tracking-wider mb-3"
                    >
                        Non-Destructive — Lock 60min
                    </Button>

                    {/* Destructive with confirmation */}
                    {!confirmDestroy ? (
                        <Button
                            fullWidth
                            variant="outline"
                            color="red"
                            leftSection={<IconAlertTriangle size="1rem" />}
                            onClick={() => setConfirmDestroy(true)}
                            className="mono-text uppercase tracking-wider"
                        >
                            Destructive Retrieval
                        </Button>
                    ) : (
                        <div className="border border-red-500/50 p-4 flex flex-col gap-3">
                            <Group gap="xs">
                                <IconAlertTriangle size="1rem" color="#ef4444" />
                                <Text size="sm" fw={700} c="red.5" className="mono-text uppercase">Confirm Permanent Deletion</Text>
                            </Group>
                            <Text size="xs" c="dimmed">
                                This action will permanently remove this data from the pool. It cannot be undone.
                            </Text>
                            <Group grow>
                                <Button variant="outline" color="gray" size="xs" onClick={() => setConfirmDestroy(false)} className="mono-text">
                                    Cancel
                                </Button>
                                <Button color="red" variant="filled" size="xs" onClick={() => handleRetrieve(true)} className="mono-text uppercase">
                                    Confirm Destroy
                                </Button>
                            </Group>
                        </div>
                    )}
                </div>
            )}

            {/* Final Retrieval Results */}
            {retrievedData && (
                <div className="industrial-panel-active p-8 border-t-2 border-t-blue-500">
                    <Group mb="xl" justify="space-between" align="flex-start">
                        <Group gap="md">
                            <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                                <IconDatabaseSearch size="1.5rem" color="#3b82f6" />
                            </div>
                            <div>
                                <Text fw={700} size="lg" c="white" className="mono-text uppercase tracking-widest">Retrieval Successful</Text>
                                <Text size="xs" c="dimmed" className="mono-text uppercase tracking-tighter">
                                    Method: {retrievalMethod === 'destroy' ? 'DESTRUCTIVE (PERMANENT REMOVAL)' : 'NON-DESTRUCTIVE (60 MIN LOCK)'}
                                </Text>
                            </div>
                        </Group>

                        <Group gap="xs">
                            <SegmentedControl
                                value={viewMode}
                                onChange={setViewMode}
                                data={[
                                    { label: <Group gap="xs" wrap="nowrap" align="center"><IconEye size="0.8rem" /> Visual</Group>, value: 'visual' },
                                    { label: <Group gap="xs" wrap="nowrap" align="center"><IconCode size="0.8rem" /> JSON</Group>, value: 'json' },
                                ]}
                                size="xs"
                                color="blue"
                                className="mono-text"
                            />

                            <CopyButton value={JSON.stringify(retrievedData, null, 2)} timeout={2000}>
                                {({ copied, copy }) => (
                                    <Button
                                        color={copied ? 'teal' : 'blue'}
                                        variant="subtle"
                                        size="xs"
                                        onClick={copy}
                                        leftSection={copied ? <IconCheck size="0.8rem" /> : <IconCopy size="0.8rem" />}
                                        className="mono-text"
                                    >
                                        {copied ? 'Copied' : 'Copy JSON'}
                                    </Button>
                                )}
                            </CopyButton>
                        </Group>
                    </Group>

                    {viewMode === 'json' ? (
                        <div className="bg-[#050505] p-6 border border-[#222] rounded-sm mb-8 relative">
                            <pre className="mono-text text-[13px] leading-relaxed text-blue-300 overflow-auto max-h-[400px] custom-scrollbar">
                                {JSON.stringify(retrievedData, null, 2)}
                            </pre>
                            <div className="absolute top-0 right-0 p-2 opacity-20 pointer-events-none">
                                <IconApi size="4rem" />
                            </div>
                        </div>
                    ) : (
                        <Box mb="xl" className="bg-[#0a0a0a] border border-[#222] rounded-sm p-6 max-h-[600px] overflow-auto custom-scrollbar">
                            <Text size="xs" className="mono-text uppercase tracking-widest mb-6" c="blue.5">Decoded Dynamic Overview</Text>

                            <div className="flex flex-col gap-2">
                                <DataNode data={retrievedData} />
                            </div>
                        </Box>
                    )}

                    <Group grow>
                        <Button
                            variant="outline"
                            color="gray"
                            className="mono-text uppercase tracking-widest"
                            onClick={() => {
                                setRetrievedData(null);
                                setHasSearched(false);
                                setSearchResult(null);
                            }}
                        >
                            Return to Interface
                        </Button>
                        <Button
                            variant="filled"
                            color="blue"
                            className="mono-text uppercase tracking-widest"
                            onClick={() => router.push('/user')}
                        >
                            Exit to Dashboard
                        </Button>
                    </Group>
                </div>
            )}
        </div>
    );
}

