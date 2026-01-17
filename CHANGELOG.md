# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Generic network devices (switches, routers, firewalls, load balancers)
- Network port configuration and management
- Enhanced edge labels with protocol information (BGP, Multicast, OSPF, etc.)
- Z-index/layer ordering controls (bring to front, send to back, etc.)
- Keyboard shortcuts for layer management
- Parent-child node placement with automatic detection
- Component resizing with drag handles
- Delete functionality with keyboard shortcuts

### Fixed
- Toolbar buttons now work correctly
- Delete button properly removes selected items
- Parent dimensions preserved when children are added
- Node placement inside parent containers
- Connection visibility improved with enhanced edge labels

### Changed
- Improved connection visibility with rich edge labels
- Enhanced metadata support for network devices
- Better parent-child relationship handling

## [0.1.0] - 2024-01-XX

### Added
- Initial release
- Drag & drop infrastructure diagramming
- AWS resource palette (50+ resources)
- Auto-layout with ELK.js
- Terraform export (HCL and JSON)
- Terraform import (plan and state)
- PNG/SVG export
- Infrastructure Wizard (7-step guided flow)
- AI-powered natural language input
- Real-time validation
- Comments and annotations
- Version history
- Collaboration framework (Y.js ready)
- Keyboard shortcuts
- Copy/paste/duplicate functionality
- Alignment and distribution tools
- Undo/redo system

[Unreleased]: https://github.com/YOUR_USERNAME/infra-diagrammer/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/YOUR_USERNAME/infra-diagrammer/releases/tag/v0.1.0
