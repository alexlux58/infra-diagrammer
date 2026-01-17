# 🏗️ InfraDiagrammer

**Visual Infrastructure as Code Editor for AWS**

Design, visualize, and export cloud infrastructure through an intuitive drag-and-drop interface with AI-powered natural language generation.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/React-18.x-61dafb.svg)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178c6.svg)
![React Flow](https://img.shields.io/badge/React%20Flow-12.x-ff0072.svg)

---

## ✨ Features

### 🎨 Visual Diagram Editor
- **Drag & Drop** - Add AWS resources from the palette directly onto the canvas
- **Smart Connections** - Draw edges between resources with automatic routing
- **Nested Resources** - Place EC2 instances inside Subnets inside VPCs
- **Auto-Layout** - One-click automatic arrangement using ELK.js algorithms
- **Real-time Validation** - Catch misconfigurations as you design
- **Copy/Paste** - Duplicate resources with Ctrl+C/V
- **Alignment Tools** - Align and distribute selected nodes

### 🤖 AI-Powered Generation
- **Natural Language Input** - Describe your infrastructure in plain English
- **Intelligent Parsing** - Automatically identifies AWS resources from descriptions
- **Auto-Layout** - Generated diagrams are automatically arranged
- **Example Prompts** - Quick-start templates for common architectures

### 🧙 Infrastructure Wizard
- **7-Step Guided Flow** - Create infrastructure step by step
- **CIDR Calculator** - Smart subnet sizing and allocation
- **Cost Estimation** - Preview monthly costs before generating
- **Best Practices** - Built-in recommendations for HA and security

### 📦 Export Capabilities
- **Terraform HCL** - Export production-ready Terraform code
- **Terraform JSON** - Machine-readable format for automation
- **PNG/SVG** - High-quality images for documentation
- **JSON** - Full graph state for backup and collaboration

### 📥 Import Capabilities
- **Terraform Plan** - Import from `terraform show -json plan.out`
- **Terraform State** - Import from `terraform show -json`
- **Graph JSON** - Restore from previously exported diagrams

### 👥 Collaboration Features
- **Comments & Annotations** - Add notes to resources
- **Version History** - Save and restore diagram versions
- **Real-time Collaboration** - Y.js framework ready for multi-user editing
- **Room-based Sharing** - Generate shareable room links

### 🔒 AWS Resource Support (50+)
- **Networking**: VPC, Subnet, IGW, NAT, Route Tables, Transit Gateway
- **Compute**: EC2, Lambda, ECS, EKS, Fargate, Auto Scaling
- **Database**: RDS, Aurora, DynamoDB, ElastiCache, Redshift
- **Storage**: S3, EFS, EBS
- **Security**: Security Groups, NACLs, WAF, KMS, IAM
- **Load Balancing**: ALB, NLB, CloudFront, API Gateway
- **Monitoring**: CloudWatch, SNS, SQS, EventBridge

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/infra-diagrammer.git
cd infra-diagrammer

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Basic Usage

1. **Add Resources** - Drag items from the left palette onto the canvas
2. **Connect Resources** - Click and drag from one node's handle to another
3. **Edit Properties** - Click a node to edit its properties in the inspector
4. **Auto Layout** - Click the grid icon to automatically arrange nodes
5. **Export** - Use the toolbar buttons to export your diagram

---

## 🏗️ Architecture

```
src/
├── components/
│   ├── ai/
│   │   └── NaturalLanguageInput.tsx  # AI infrastructure generator
│   ├── inspector/
│   │   └── ResourceForms.tsx         # Resource-specific property forms
│   ├── nodes/
│   │   ├── CustomNode.tsx            # Generic resource node
│   │   ├── VPCNode.tsx               # VPC container node
│   │   └── SubnetNode.tsx            # Subnet container node
│   ├── panels/
│   │   ├── CommentsPanel.tsx         # Comments & annotations
│   │   ├── HistoryPanel.tsx          # Version history
│   │   └── CollaborationPanel.tsx    # Real-time collaboration UI
│   ├── wizard/
│   │   └── InfraWizard.tsx           # 7-step infrastructure wizard
│   ├── Sidebar.tsx                   # Resource palette & panels
│   └── Toolbar.tsx                   # Action toolbar with dropdowns
├── core/
│   ├── store.ts                      # Zustand state management
│   ├── layout.ts                     # ELK.js layout engine
│   ├── validation.ts                 # 10 validation rules
│   ├── export.ts                     # PNG/SVG/Terraform export
│   ├── import.ts                     # Terraform plan/state import
│   └── collaboration.ts              # Y.js collaboration framework
├── hooks/
│   └── useKeyboardShortcuts.ts       # Keyboard shortcuts handler
├── types/
│   └── graph.ts                      # Graph model types
├── lib/
│   └── utils.ts                      # Helper functions
└── App.tsx                           # Main application
```

### Key Design Decisions

1. **Graph-First Architecture** - The diagram is a view of the underlying graph model, enabling multiple representations and easy serialization.

2. **Zustand for State** - Lightweight, TypeScript-friendly state management with immer for immutable updates.

3. **React Flow for Rendering** - Industry-standard node-based editor with excellent DX and performance.

4. **ELK.js for Layout** - Best-in-class hierarchical layout algorithm for nested network diagrams.

---

## 🔧 Configuration

### Layout Options

```typescript
const layoutConfig = {
  algorithm: 'elk-layered',  // elk-layered | elk-force | dagre
  direction: 'TB',           // TB | LR | BT | RL
  spacing: {
    horizontal: 60,
    vertical: 60,
    layer: 100
  }
};
```

### Keyboard Shortcuts

#### Selection & Editing
| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd + A` | Select All | Selects all nodes and edges in the diagram |
| `Ctrl/Cmd + C` | Copy | Copies selected items to clipboard |
| `Ctrl/Cmd + V` | Paste | Pastes items from clipboard |
| `Ctrl/Cmd + X` | Cut | Cuts selected items to clipboard |
| `Ctrl/Cmd + D` | Duplicate | Duplicates selected items |
| `Delete` | Delete Selected | Deletes currently selected items |
| `Ctrl/Cmd + Delete` | Delete All | Deletes selected items, or selects all and deletes if nothing is selected |
| `Escape` | Clear Selection | Deselects all items |

#### History & Undo/Redo
| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd + Z` | Undo | Undoes the last action |
| `Ctrl/Cmd + Shift + Z` | Redo | Redoes the last undone action |
| `Ctrl/Cmd + Y` | Redo | Alternative redo shortcut |

#### Layer Ordering (Z-Index)
| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd + Shift + ↑` | Bring Forward | Moves selected element(s) one layer forward |
| `Ctrl/Cmd + Shift + ↓` | Send Backward | Moves selected element(s) one layer backward |
| `Ctrl/Cmd + Shift + Alt + ↑` | Bring to Front | Moves selected element(s) to the very top |
| `Ctrl/Cmd + Shift + Alt + ↓` | Send to Back | Moves selected element(s) to the very bottom |

#### Layout & Operations
| Shortcut | Action | Description |
|----------|--------|-------------|
| `Ctrl/Cmd + L` | Auto Layout | Automatically arranges all nodes using layout algorithm |
| `Ctrl/Cmd + Shift + V` | Validate | Validates the current graph structure |
| `Ctrl/Cmd + S` | Save/Export | Exports the current graph as JSON file |

**Note**: Shortcuts are disabled when typing in input fields. Canvas must be focused for shortcuts to work.

### Validation Rules

The validation engine checks for:
- ❌ Overlapping CIDR blocks
- ⚠️ Public subnets without IGW routes
- ⚠️ Private subnets without NAT routes
- ⚠️ Open security groups (0.0.0.0/0)
- ⚠️ Load balancers without targets
- ⚠️ NAT Gateway placement issues
- ⚠️ Orphan resources (no connections)
- ℹ️ Multi-AZ recommendations
- ℹ️ Single AZ warnings
- ℹ️ Best practice recommendations

---

## 🛠️ Development

### Available Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
npm run lint         # Run ESLint
npm run typecheck    # Run TypeScript compiler
npm run test         # Run unit tests
npm run test:e2e     # Run E2E tests
```

### Adding New Resource Types

1. Add type to `src/types/graph.ts`:
```typescript
export type ResourceType = 
  | 'existing-types'
  | 'your-new-type';
```

2. Add to palette in `src/components/Sidebar.tsx`:
```typescript
const RESOURCES: ResourceItem[] = [
  { type: 'your-new-type', name: 'Display Name', category: 'compute' },
];
```

3. Optionally create a custom node component in `src/components/nodes/`.

---

## 📋 Roadmap

### Phase 1: Core (Complete)
- [x] React Flow canvas
- [x] Basic node types
- [x] Drag & drop from palette
- [x] Edge connections
- [x] Auto-layout with ELK
- [x] Save/load JSON
- [x] PNG/SVG export
- [x] Infrastructure Wizard (7-step guided flow)
- [x] Enhanced validation (10 rules)
- [x] Keyboard shortcuts
- [x] Resource-specific property forms

### Phase 2: Enhanced Editing (Complete)
- [x] Node resizing (VPC/Subnet nodes)
- [x] Group/ungroup operations
- [x] Copy/paste with Ctrl+C/V
- [x] Cut and duplicate (Ctrl+X, Ctrl+D)
- [x] Multi-select alignment tools
- [x] Node distribution (horizontal/vertical)
- [x] Undo/redo system

### Phase 3: AI Integration (Complete)
- [x] Natural language input
- [x] AI-powered infrastructure generation
- [x] Example prompts and suggestions
- [x] CIDR calculator (in wizard)

### Phase 4: Terraform (Complete)
- [x] Import terraform plan JSON
- [x] Import terraform state
- [x] Export HCL modules
- [x] Variable extraction
- [x] Provider configuration

### Phase 5: Collaboration (Complete)
- [x] Real-time collaboration framework (Y.js ready)
- [x] Comments and annotations
- [x] Version history with restore
- [x] Room-based collaboration UI

### Phase 6: Advanced Features (Complete)
- [x] Generic network devices (switches, routers, firewalls, load balancers)
- [x] Network port configuration and management
- [x] Enhanced edge labels with protocol information (BGP, Multicast, OSPF, etc.)
- [x] Z-index/layer ordering controls
- [x] Component resizing with drag handles
- [x] Parent-child node placement with automatic detection
- [x] Connection visibility improvements
- [x] Keyboard shortcuts for all operations

---

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## 🙏 Acknowledgments

- [React Flow](https://reactflow.dev/) - Node-based UI library
- [ELK.js](https://github.com/kieler/elkjs) - Graph layout algorithms
- [Zustand](https://zustand-demo.pmnd.rs/) - State management
- [Tailwind CSS](https://tailwindcss.com/) - Styling
- [Lucide Icons](https://lucide.dev/) - Icon library
- [AWS Architecture Icons](https://aws.amazon.com/architecture/icons/) - Official AWS icons

---

<p align="center">
  Made with ❤️ for the DevOps community
</p>
