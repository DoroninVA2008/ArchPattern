import { API_BASE_URL } from '../../api'
import type { StateMachineDefinition, SchemaMetadata, PublishedSchema, ApiError } from '../../types'

const FallSchema: StateMachineDefinition = {
    id: 'tz-machine', 
        initialState: '1', 
            states: [
                {
                    id: "1",
                        transitions: [
                            { 
                                event: "login",
                                    target: "3"
                            }
                        ]
                },
                    {
                        id: "2",
                        transitions: [
                            {
                                event: "show",
                                    target: "3"
                            },
                                {
                                    event: "logout",
                                        target: "1"
                                }
                        ]
                    },
                    {
                        id: "3",
                            transitions: [
                                {
                                    event: "show",
                                        target: "3"
                                },
                                    {
                                        event: "input", 
                                            target: "2" 
                                    },
                                        {
                                            event: "logout",
                                                target: "1" 
                                        }
                            ]
                    }
            ]
}

export class AdminStrangler {
    private useRealApi: boolean = false;

    public setUseRealApi(val: boolean): void {
        this.useRealApi = val;
    }

    public isRealApi(): boolean {
        return this.useRealApi;
    }

    public async getLatestPublished(): Promise<PublishedSchema> {
        if (!this.useRealApi) {
            return { version: 0, uploadedAt: new Date().toISOString(), definition: FallSchema }
        }

        const metaRes = await fetch(`${API_BASE_URL}/admin/schemas/latest`);
        if (!metaRes.ok) {
            throw new Error('Ошибка загрузки метаданных')
        }

        const meta: SchemaMetadata = await metaRes.json();

        const schemaRes = await fetch(`${API_BASE_URL}/admin/schemas/${meta.version}`);
        return schemaRes.json();
    }

  public async publishSchema(definition: StateMachineDefinition): Promise<SchemaMetadata> {
        if (!this.useRealApi) {
            return {
                version: 1,
                    machineId: definition.id,
                        uploadedAt: new Date().toISOString(),
                            message: 'Опубликовано локально (Mock)',
            }
        }

        const res = await fetch(`${API_BASE_URL}/admin/schemas`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(definition),
        });

        if (!res.ok) {
            const err: ApiError = await res.json();
            throw new Error(`${err.status}: ${err.message}`);
        }

            return res.json();
  }
}