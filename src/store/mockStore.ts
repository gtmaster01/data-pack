import { create } from 'zustand';

export type InputField = { id: string; name: string; type: 'boolean' | 'int' | 'string'; mandatory: boolean; defaultValue: string };
export type OutputField = { id: string; name: string; type: string }; // For react-flow nodes
export type Workflow = {
    id: string;
    name: string;
    description: string;
    active: boolean;
    inputs: InputField[];
    outputs: OutputField[];
    ownerId?: number;
    tags?: { label: string; color: string }[];
    // API settings
    apiPayloadJson?: string;
    // Trigger settings
    triggerMethod?: string;
    triggerUrl?: string;
    triggerAuthHeader?: string;
    triggerBody?: string;
};

export type DataItem = {
    id: string;
    workflowId: string;
    lockedUntil: string | null; // ISO Date String
    variant: Record<string, string>; // The filtered variant map
};

interface MockState {
    workflows: Workflow[];
    dataItems: DataItem[];
    addWorkflow: (wf: Workflow) => void;
    updateWorkflow: (id: string, wf: Partial<Workflow>) => void;
    deleteWorkflow: (id: string) => void;
    generateData: (workflowId: string, variant: Record<string, string>) => void;
    consumeData: (dataId: string, destroy: boolean) => void;
    currentUserRole: 'admin' | 'user';
    setCurrentUserRole: (role: 'admin' | 'user') => void;
    getFullWorkflowConfig: (id: string) => Workflow & { parsedApiPayload: any };
}

const initialWorkflows: Workflow[] = [
    {
        id: 'w1',
        name: 'Založení klienta - Kreditní karta',
        description: 'Proces pro schválení a vydání nové kreditní karty typu Premium',
        active: true,
        inputs: [
            { id: 'i1', name: 'Měsíční příjem (CZK)', type: 'int', mandatory: true, defaultValue: '45000' },
            { id: 'i2', name: 'Typ zaměstnání', type: 'string', mandatory: true, defaultValue: 'Zaměstnanec' },
            { id: 'i3', name: 'Požadovaný limit', type: 'int', mandatory: false, defaultValue: '50000' }
        ],
        outputs: [
            { id: 'o1', name: 'Credit Score Result', type: 'json' },
            { id: 'o2', name: 'Contract PDF URL', type: 'string' }
        ],
        ownerId: 1,
        tags: [
            { label: '1IB', color: 'blue' },
            { label: 'CEB', color: 'cyan' },
            { label: 'KK', color: 'grape' }
        ]
    },
    {
        id: 'w2',
        name: 'Založení klienta - Spořicí účet',
        description: 'Otevření spořicího účtu s úrokem 4.5% p.a. a bonusovými funkcemi',
        active: true,
        inputs: [
            { id: 'i1', name: 'Počáteční vklad (CZK)', type: 'int', mandatory: true, defaultValue: '1000' },
            { id: 'i2', name: 'Měna účtu', type: 'string', mandatory: true, defaultValue: 'CZK' },
            { id: 'i3', name: 'Marketingový souhlas', type: 'boolean', mandatory: false, defaultValue: 'true' }
        ],
        outputs: [
            { id: 'o1', name: 'Account Number', type: 'string' },
            { id: 'o2', name: 'IBAN', type: 'string' }
        ],
        ownerId: 2,
        tags: [{ label: 'SPORICI UCET', color: 'teal' }]
    }
];

export const useMockStore = create<MockState>((set, get) => ({
    workflows: initialWorkflows,
    dataItems: Array.from({ length: 15 }).map((_, i) => ({
        id: `d_w1_${i}`,
        workflowId: 'w1',
        lockedUntil: null,
        variant: { 'Měsíční příjem (CZK)': '45000', 'Typ zaměstnání': 'Zaměstnanec', 'Požadovaný limit': '50000' }
    })), // populate initial dummy data for w1
    currentUserRole: 'admin',
    setCurrentUserRole: (role) => set({ currentUserRole: role }),

    addWorkflow: (wf) => set((state) => ({ workflows: [...state.workflows, wf] })),

    updateWorkflow: (id, wf) => set((state) => ({
        workflows: state.workflows.map(w => w.id === id ? { ...w, ...wf } : w)
    })),

    deleteWorkflow: (id) => set((state) => ({
        workflows: state.workflows.filter(w => w.id !== id),
        dataItems: state.dataItems.filter(d => d.workflowId !== id)
    })),

    generateData: (workflowId, variant) => set((state) => {
        // Simulates generating mock data immediately for the demo
        const newItems: DataItem[] = Array.from({ length: 5 }).map((_, i) => ({
            id: `d_new_${Date.now()}_${i}`,
            workflowId,
            lockedUntil: null,
            variant
        }));
        return {
            dataItems: [...state.dataItems, ...newItems]
        };
    }),

    consumeData: (dataId, destroy) => set((state) => {
        if (destroy) {
            return { dataItems: state.dataItems.filter(d => d.id !== dataId) };
        }
        // Lock for 60 minutes
        const lockTime = new Date();
        lockTime.setMinutes(lockTime.getMinutes() + 60);
        return {
            dataItems: state.dataItems.map(d => d.id === dataId ? { ...d, lockedUntil: lockTime.toISOString() } : d)
        };
    }),

    getFullWorkflowConfig: (id: string) => {
        const state = get();
        const wf = state.workflows.find((w: Workflow) => w.id === id);
        if (!wf) throw new Error("Workflow not found");

        let parsedApiPayload = {};
        if (wf.apiPayloadJson) {
            try {
                parsedApiPayload = JSON.parse(wf.apiPayloadJson);
            } catch (e) {
                console.error("Failed to parse API payload JSON", e);
            }
        } else {
            // Dynamic generation from inputs
            const userFields: Record<string, any> = {};
            wf.inputs.forEach((input: InputField) => {
                const key = input.name || `field_${input.id}`;
                switch (input.type) {
                    case 'boolean': userFields[key] = input.defaultValue === 'true'; break;
                    case 'int': userFields[key] = parseInt(input.defaultValue) || 0; break;
                    default: userFields[key] = input.defaultValue || '';
                }
            });
            parsedApiPayload = {
                meta: { requestId: 'auto', timestamp: new Date().toISOString(), pipeline: wf.name },
                parameters: userFields
            };
        }

        return { ...wf, parsedApiPayload };
    }
}));
