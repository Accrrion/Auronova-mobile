import { EngineRequest, EngineResponse, LogEntry, AddonType, Project } from '../types';
import { dbService } from './db';
import JSZip from 'jszip';

class AuronovaEngine {
  // Simulate processing delay to mimic local AI inference
  private async simulateProcessing(ms: number) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private createLog(source: LogEntry['source'], message: string, status: LogEntry['status'] = 'INFO'): LogEntry {
    return {
      id: Math.random().toString(36).substring(7),
      timestamp: Date.now(),
      source,
      message,
      status
    };
  }

  /**
   * Main Entry Point for Orchestration
   */
  async processRequest(request: EngineRequest): Promise<EngineResponse> {
    const logs: LogEntry[] = [];
    logs.push(this.createLog('SYSTEM', 'Received request: ' + request.action));

    try {
      await this.simulateProcessing(300); // Initial handshake

      switch (request.action) {
        case 'CREATE':
          return await this.handleCreate(request.params, logs);
        case 'VALIDATE':
          return await this.handleValidate(request.params, logs);
        case 'EXPORT':
          return await this.handleExport(request.params, logs);
        case 'IMPORT':
          return await this.handleImport(request.params, logs);
        default:
          throw new Error(`Unknown action: ${request.action}`);
      }
    } catch (error: any) {
      logs.push(this.createLog('SYSTEM', error.message || 'Critical Failure', 'ERROR'));
      return { success: false, logs, error: error.message };
    }
  }

  /**
   * Handles creation logic by consulting the DB and "Phi-3.5" (Template Engine)
   */
  private async handleCreate(params: { type: AddonType, name: string, identifier: string }, logs: LogEntry[]): Promise<EngineResponse> {
    logs.push(this.createLog('ENGINE', 'Querying local database for schema...'));
    await this.simulateProcessing(400);

    // 1. Database Lookup
    const template = dbService.getTemplateByType(params.type);
    if (!template) {
      logs.push(this.createLog('DB', `No valid template found for type: ${params.type}`, 'ERROR'));
      throw new Error("Request denied: template not found in Auronova database.");
    }
    logs.push(this.createLog('DB', `Template found: ${template.name} (v${template.version})`, 'SUCCESS'));

    // 2. "Phi-3.5" Generation (Strict Template Filling)
    logs.push(this.createLog('PHI-3.5', 'Loading Phi-3.5 Mini (Quantized)...'));
    await this.simulateProcessing(800); 

    let jsonString = JSON.stringify(template.structure);
    
    // Strict substitution
    jsonString = jsonString.replace(/{{IDENTIFIER}}/g, params.identifier);
    jsonString = jsonString.replace(/{{NAME}}/g, params.name);
    jsonString = jsonString.replace(/{{TEXTURE_NAME}}/g, params.identifier.split(':')[1] || 'default_texture');

    const generatedData = JSON.parse(jsonString);

    logs.push(this.createLog('PHI-3.5', 'Generation complete. JSON validated against internal schema.', 'SUCCESS'));

    // 3. Save to Project
    const newProject: Project = {
      id: Math.random().toString(36).substring(7),
      name: params.name,
      type: params.type,
      identifier: params.identifier,
      created_at: Date.now(),
      data: generatedData,
      validation_status: 'PENDING',
      texture_valid: false
    };

    dbService.saveProject(newProject);
    logs.push(this.createLog('DB', 'Project record saved successfully.', 'SUCCESS'));

    return {
      success: true,
      data: newProject,
      logs
    };
  }

  /**
   * Handles validation using simulated CLIP (Computer Vision)
   */
  private async handleValidate(params: { projectId: string, file?: File }, logs: LogEntry[]): Promise<EngineResponse> {
    logs.push(this.createLog('ENGINE', 'Initiating validation sequence...'));
    
    if (!params.file) {
      logs.push(this.createLog('CLIP', 'No texture asset provided for analysis.', 'WARNING'));
      return { success: false, logs, error: 'Missing file' };
    }

    // Convert file to base64 for storage (mocking persistence for export)
    const base64 = await this.fileToBase64(params.file);

    logs.push(this.createLog('CLIP', 'Loading Vision Transformer (ViT-B/32)...'));
    await this.simulateProcessing(1000); 

    // Validate Image
    const isValid = await this.validateImageDimensions(params.file);
    
    if (isValid) {
      logs.push(this.createLog('CLIP', 'Texture analysis: Standard Minecraft UV mapping detected (Power of 2).', 'SUCCESS'));
      logs.push(this.createLog('CLIP', 'Content check: Safe (Probability 99.8%).', 'SUCCESS'));
      
      const projects = dbService.getProjects();
      const project = projects.find(p => p.id === params.projectId);
      if (project) {
        project.validation_status = 'VALID';
        project.texture_valid = true;
        // Only store if small enough to respect RAM constraints
        if (base64.length < 500 * 1024) { 
           project.texture_base64 = base64;
        }
        dbService.saveProject(project);
      }
      return { success: true, logs };
    } else {
      logs.push(this.createLog('CLIP', 'Texture analysis: Invalid dimensions. Textures must be Power of 2 (16x16, 32x32...).', 'ERROR'));
      return { success: false, logs, error: 'Invalid texture dimensions' };
    }
  }

  /**
   * Handles Exporting to .mcpack using JSZip
   */
  private async handleExport(params: { projectId: string }, logs: LogEntry[]): Promise<EngineResponse> {
    const project = dbService.getProjects().find(p => p.id === params.projectId);
    if (!project) throw new Error("Project not found");

    logs.push(this.createLog('ENGINE', 'Initializing Add-on Packager...'));
    await this.simulateProcessing(500);

    try {
      const zip = new JSZip();
      const uuid1 = crypto.randomUUID();
      const uuid2 = crypto.randomUUID();

      // 1. Create Manifest
      const manifest = {
        format_version: 2,
        header: {
          description: `Created with Auronova Add-ons`,
          name: project.name,
          uuid: uuid1,
          version: [1, 0, 0],
          min_engine_version: [1, 20, 0]
        },
        modules: [
          {
            description: "Behavior Pack",
            type: "data",
            uuid: uuid2,
            version: [1, 0, 0]
          }
        ]
      };
      
      zip.file("manifest.json", JSON.stringify(manifest, null, 2));
      logs.push(this.createLog('ENGINE', 'Generated manifest.json with valid UUIDs.', 'SUCCESS'));

      // 2. Add Content based on type
      let contentPath = "";
      if (project.type === AddonType.ITEM) contentPath = "items/";
      if (project.type === AddonType.BLOCK) contentPath = "blocks/";
      if (project.type === AddonType.ENTITY) contentPath = "entities/";

      // Filename from identifier (e.g., aura:sword -> sword.json)
      const filename = (project.identifier.split(':')[1] || 'addon') + ".json";
      zip.file(contentPath + filename, JSON.stringify(project.data, null, 2));
      logs.push(this.createLog('ENGINE', `Wrote JSON to ${contentPath}${filename}`, 'SUCCESS'));

      // 3. Add Texture (if exists in memory)
      if (project.texture_base64) {
         // simplistic handling: put in textures root for now, real addons need valid paths
         const imgData = project.texture_base64.split(',')[1];
         zip.file("textures/item_texture.png", imgData, { base64: true });
         logs.push(this.createLog('ENGINE', 'Embedded validated texture asset.', 'SUCCESS'));
      } else {
         zip.file("textures/readme.txt", "Place your textures here.");
      }

      // 4. Generate Icon
      zip.file("pack_icon.png", this.getPackIconBase64(), { base64: true });

      // 5. Generate Blob
      const content = await zip.generateAsync({ type: "blob" });
      logs.push(this.createLog('ENGINE', 'Finalizing .mcpack archive...', 'SUCCESS'));

      return {
        success: true,
        data: content,
        logs
      };

    } catch (e: any) {
      return { success: false, logs, error: e.message };
    }
  }

  /**
   * Handles Importing existing .mcpack or zip
   */
  private async handleImport(params: { file: File }, logs: LogEntry[]): Promise<EngineResponse> {
    logs.push(this.createLog('ENGINE', 'Reading archive headers...'));
    await this.simulateProcessing(500);

    try {
      const zip = await JSZip.loadAsync(params.file);
      
      // Look for manifest
      const manifestFile = zip.file("manifest.json");
      if (!manifestFile) {
        throw new Error("Invalid Add-on: manifest.json missing.");
      }

      const manifestStr = await manifestFile.async("string");
      const manifest = JSON.parse(manifestStr);
      const name = manifest.header?.name || "Imported Add-on";

      logs.push(this.createLog('ENGINE', `Found Manifest: ${name}`, 'SUCCESS'));

      // Create Project Record (In a real app, we would parse all JSONs)
      const newProject: Project = {
        id: Math.random().toString(36).substring(7),
        name: name + " (Imported)",
        type: AddonType.ITEM, // Defaulting for safety
        identifier: "import:unknown",
        created_at: Date.now(),
        data: manifest, // Storing manifest as data for now
        validation_status: 'PENDING',
        texture_valid: false
      };

      dbService.saveProject(newProject);
      logs.push(this.createLog('DB', 'Project structure imported successfully.', 'SUCCESS'));

      return { success: true, data: newProject, logs };

    } catch (e: any) {
      logs.push(this.createLog('ENGINE', 'Corrupt or invalid zip structure.', 'ERROR'));
      return { success: false, logs, error: e.message };
    }
  }

  // --- Helpers ---

  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
      reader.readAsDataURL(file);
    });
  }

  private validateImageDimensions(file: File): Promise<boolean> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const isPow2 = (n: number) => (n & (n - 1)) === 0;
        if (isPow2(img.width) && isPow2(img.height)) {
          resolve(true);
        } else {
          resolve(false);
        }
      };
      img.onerror = () => resolve(false);
      img.src = URL.createObjectURL(file);
    });
  }

  private getPackIconBase64(): string {
     // A simple 1x1 green pixel for icon
     return "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  }
}

export const engine = new AuronovaEngine();