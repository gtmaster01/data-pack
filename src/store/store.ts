import { create } from 'zustand';

export type InputField = { id: string; name: string; type: 'boolean' | 'int' | 'string' | 'select'; mandatory: boolean; defaultValue: string; options?: string[]; mode?: 'editable' | 'fixed' | 'hidden'; apiIncluded?: boolean };
export type OutputField = { id: string; name: string; type: string };
export type Workflow = {
    id: string;
    name: string;
    description: string;
    active: boolean;
    inputs: InputField[];
    outputs: OutputField[];
    ownerId?: number;
    token: string;
    tags?: { label: string; color: string }[];
    apiPayloadJson?: string;
    triggerMethod?: string;
    triggerUrl?: string;
    triggerAuthHeader?: string;
    triggerBody?: string;
};

export type DataItem = {
    id: string;
    workflowId: string;
    data: Record<string, any>;
    lockedUntil: string | null;
    createdAt?: string;
};

interface AppState {
    workflows: Workflow[];
    dataItems: DataItem[];
    loading: boolean;

    fetchWorkflows: () => Promise<void>;
    fetchDataItems: (workflowId: string) => Promise<void>;
    addWorkflow: (wf: Omit<Workflow, 'id' | 'token'> & { id?: string }) => Promise<void>;
    updateWorkflow: (id: string, wf: Partial<Workflow>) => Promise<void>;
    deleteWorkflow: (id: string) => Promise<void>;
    generateData: (workflowId: string, variant: Record<string, string>) => Promise<void>;
    consumeData: (dataId: string, destroy: boolean) => Promise<void>;

    currentUserRole: 'admin' | 'user';
    setCurrentUserRole: (role: 'admin' | 'user') => void;
    getFullWorkflowConfig: (id: string) => Workflow & { parsedApiPayload: any };
}

export const useStore = create<AppState>((set, get) => ({
    workflows: [],
    dataItems: [],
    loading: false,
    currentUserRole: 'admin',

    setCurrentUserRole: (role) => set({ currentUserRole: role }),

    fetchWorkflows: async () => {
        set({ loading: true });
        const res = await fetch('/api/workflows');
        const data = await res.json();
        set({ workflows: data, loading: false });
    },

    fetchDataItems: async (workflowId: string) => {
        const res = await fetch(`/api/workflows/${workflowId}/data`);
        const items = await res.json();
        set((state) => {
            const other = state.dataItems.filter((d) => d.workflowId !== workflowId);
            return { dataItems: [...other, ...items] };
        });
    },

    addWorkflow: async (wf) => {
        const res = await fetch('/api/workflows', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(wf),
        });
        const created = await res.json();
        set((state) => ({ workflows: [...state.workflows, created] }));
    },

    updateWorkflow: async (id, wf) => {
        const res = await fetch(`/api/workflows/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(wf),
        });
        const updated = await res.json();
        set((state) => ({
            workflows: state.workflows.map((w) => (w.id === id ? updated : w)),
        }));
    },

    deleteWorkflow: async (id) => {
        await fetch(`/api/workflows/${id}`, { method: 'DELETE' });
        set((state) => ({
            workflows: state.workflows.filter((w) => w.id !== id),
            dataItems: state.dataItems.filter((d) => d.workflowId !== id),
        }));
    },

    generateData: async (workflowId, variant) => {
        const res = await fetch(`/api/workflows/${workflowId}/data`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ variant }),
        });
        const newItems = await res.json();
        set((state) => ({
            dataItems: [...state.dataItems, ...newItems],
        }));
    },

    consumeData: async (dataId, destroy) => {
        const res = await fetch(`/api/data/${dataId}/consume`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ destroy }),
        });
        if (destroy) {
            set((state) => ({
                dataItems: state.dataItems.filter((d) => d.id !== dataId),
            }));
        } else {
            const updated = await res.json();
            set((state) => ({
                dataItems: state.dataItems.map((d) =>
                    d.id === dataId ? updated : d
                ),
            }));
        }
    },

    getFullWorkflowConfig: (id: string) => {
        const state = get();
        const wf = state.workflows.find((w) => w.id === id);
        if (!wf) throw new Error('Workflow not found');

        let parsedApiPayload = {};
        if (wf.apiPayloadJson) {
            try {
                parsedApiPayload = JSON.parse(wf.apiPayloadJson);
            } catch {
                console.error('Failed to parse API payload JSON');
            }
        } else {
            const userFields: Record<string, any> = {};
            wf.inputs.forEach((input) => {
                const key = input.name || `field_${input.id}`;
                switch (input.type) {
                    case 'boolean': userFields[key] = input.defaultValue === 'true'; break;
                    case 'int': userFields[key] = parseInt(input.defaultValue) || 0; break;
                    default: userFields[key] = input.defaultValue || '';
                }
            });
            parsedApiPayload = {
                meta: { requestId: 'auto', timestamp: new Date().toISOString(), pipeline: wf.name },
                parameters: userFields,
            };
        }

        return { ...wf, parsedApiPayload };
    },
}));
