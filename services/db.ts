import { AddonTemplate, AddonType, Project } from '../types';

// Initial Seed Data (Simulating the 'Auronova Engine' folder content)
const INITIAL_TEMPLATES: AddonTemplate[] = [
  {
    id: 'tpl_sword_01',
    type: AddonType.ITEM,
    name: 'Standard Sword',
    version: 1,
    schema_version: '1.20.0',
    required_assets: ['icon'],
    structure: {
      format_version: "1.20.0",
      "minecraft:item": {
        description: {
          identifier: "{{IDENTIFIER}}",
          category: "equipment"
        },
        components: {
          "minecraft:icon": {
            texture: "{{TEXTURE_NAME}}"
          },
          "minecraft:display_name": {
            value: "{{NAME}}"
          },
          "minecraft:hand_equipped": true,
          "minecraft:max_stack_size": 1,
          "minecraft:damage": 5
        }
      }
    }
  },
  {
    id: 'tpl_block_01',
    type: AddonType.BLOCK,
    name: 'Decoration Block',
    version: 1,
    schema_version: '1.20.0',
    required_assets: ['texture_up', 'texture_side', 'texture_down'],
    structure: {
      format_version: "1.20.0",
      "minecraft:block": {
        description: {
          identifier: "{{IDENTIFIER}}"
        },
        components: {
          "minecraft:display_name": "{{NAME}}",
          "minecraft:geometry": "geometry.block",
          "minecraft:material_instances": {
            "*": {
              "texture": "{{TEXTURE_NAME}}",
              "render_method": "opaque"
            }
          }
        }
      }
    }
  }
];

class DatabaseService {
  private projectsKey = 'auronova_projects';
  private templatesKey = 'auronova_templates';

  constructor() {
    this.init();
  }

  private init() {
    // Load initial templates if not present
    const existingTemplates = localStorage.getItem(this.templatesKey);
    if (!existingTemplates) {
      localStorage.setItem(this.templatesKey, JSON.stringify(INITIAL_TEMPLATES));
    }
  }

  getTemplates(): AddonTemplate[] {
    const data = localStorage.getItem(this.templatesKey);
    return data ? JSON.parse(data) : [];
  }

  getTemplateByType(type: AddonType): AddonTemplate | undefined {
    const templates = this.getTemplates();
    return templates.find(t => t.type === type);
  }

  getProjects(): Project[] {
    const data = localStorage.getItem(this.projectsKey);
    return data ? JSON.parse(data) : [];
  }

  saveProject(project: Project): void {
    const projects = this.getProjects();
    const index = projects.findIndex(p => p.id === project.id);
    if (index >= 0) {
      projects[index] = project;
    } else {
      projects.push(project);
    }
    localStorage.setItem(this.projectsKey, JSON.stringify(projects));
  }

  deleteProject(id: string): void {
    const projects = this.getProjects();
    const filtered = projects.filter(p => p.id !== id);
    localStorage.setItem(this.projectsKey, JSON.stringify(filtered));
  }
}

export const dbService = new DatabaseService();