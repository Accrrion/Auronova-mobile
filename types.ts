export enum AddonType {
  ITEM = 'ITEM',
  BLOCK = 'BLOCK',
  ENTITY = 'ENTITY'
}

export interface AddonTemplate {
  id: string;
  type: AddonType;
  name: string;
  version: number;
  schema_version: string;
  structure: any; // The JSON structure of the MC addon
  required_assets: string[];
}

export interface LogEntry {
  id: string;
  timestamp: number;
  source: 'ENGINE' | 'DB' | 'PHI-3.5' | 'CLIP' | 'SYSTEM' | 'CLOUD';
  message: string;
  status: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
}

export interface Project {
  id: string;
  name: string;
  type: AddonType;
  identifier: string; // e.g. aura:mysword
  created_at: number;
  data: any;
  validation_status: 'PENDING' | 'VALID' | 'INVALID';
  texture_valid: boolean;
  texture_base64?: string; // Cache small textures for export
}

export interface EngineRequest {
  action: 'CREATE' | 'VALIDATE' | 'EXPORT' | 'IMPORT';
  params: any;
}

export interface EngineResponse {
  success: boolean;
  data?: any;
  logs: LogEntry[];
  error?: string;
}

export enum ViewState {
  HOME = 'HOME',
  CREATE = 'CREATE',
  LIBRARY = 'LIBRARY',
  VALIDATE = 'VALIDATE',
  SETTINGS = 'SETTINGS'
}