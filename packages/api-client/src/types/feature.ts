export interface FeatureDescriptor {
  uuid: string;
  name?: string;
  /** Original server payload for forward compatibility. */
  raw?: unknown;
}

export interface FeatureStateBody {
  active: boolean;
  arguments?: Record<string, unknown>;
}
