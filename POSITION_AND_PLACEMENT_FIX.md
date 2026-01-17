# Position & Placement Fix

## Issues Fixed

1. **Duplicate Key Warnings**: Removed duplicate z-index functions (bringToFront, sendToBack, bringForward, sendBackward)
2. **Random Node Movement**: Fixed nodes not staying where placed
3. **Size Not Preserved**: Fixed nodes reverting to original size after resize
4. **Parent-Child Placement**: Fixed inability to place nodes inside parent containers

## Root Causes

### 1. Duplicate Functions
- Z-index functions were defined twice in the store
- Caused build warnings and potential conflicts

### 2. Position Conversion Issues
- React Flow uses **relative positioning** for children when `parentId` is set
- Store was using **absolute positioning** for all nodes
- Mismatch caused nodes to jump when parentId was set/removed

### 3. Sync Conflicts
- `useEffect` sync was overwriting positions during drag operations
- No protection against sync during user interactions

### 4. Dimension Preservation
- Parent dimensions weren't being preserved when children were added
- Resize operations weren't preserving positions

## Solutions Implemented

### 1. Removed Duplicate Functions
- Removed second set of z-index functions from store
- Kept only the first, complete implementation

### 2. Position Conversion System
Modified `updateNode` in store to handle position conversion:

**When Adding to Parent:**
- Converts absolute position to relative: `relative = absolute - parent.position`
- Stores relative position in store

**When Removing from Parent:**
- Converts relative position to absolute: `absolute = relative + parent.position`
- Stores absolute position in store

**When Changing Parent:**
- Converts through absolute: `absolute = oldRelative + oldParent.position`
- Then: `newRelative = absolute - newParent.position`

### 3. Interaction Protection
- Added `isInteractingRef` to track drag/resize operations
- Prevents sync from overwriting positions during user interactions
- Resets after interaction completes

### 4. Enhanced Position Preservation
- `moveNode` and `moveNodes` now preserve positions exactly
- `resizeNode` preserves position during resize
- `onNodeDragStop` handles position conversion correctly
- `onDrop` preserves positions when setting parentId

### 5. Improved Drop Detection
- Better parent-child relationship validation
- More accurate bounds checking
- Position preservation during drop

## Technical Details

### Position Storage Strategy

**Root Nodes (no parentId):**
- Store absolute positions
- React Flow uses absolute positions

**Child Nodes (has parentId):**
- Store relative positions (relative to parent)
- React Flow uses relative positions
- Conversion happens automatically in `updateNode`

### Sync Protection

```typescript
const isInteractingRef = useRef(false);

// During drag/resize
isInteractingRef.current = true;

// In sync effect
if (isInteractingRef.current) {
  return; // Skip sync during interaction
}
```

### Position Conversion Logic

```typescript
// Adding to parent
relativePosition = {
  x: absolutePosition.x - parent.position.x,
  y: absolutePosition.y - parent.position.y,
};

// Removing from parent
absolutePosition = {
  x: relativePosition.x + parent.position.x,
  y: relativePosition.y + parent.position.y,
};
```

## Testing

To verify fixes work:

1. **Place Region in AWS Account:**
   - Drag AWS Account onto canvas
   - Resize it (e.g., 600x500)
   - Drag Region and drop inside AWS Account
   - ✅ Region should stay inside
   - ✅ AWS Account should maintain size
   - ✅ No random movement

2. **Resize Components:**
   - Select a component
   - Drag resize handles
   - Release
   - ✅ Component should stay at new size
   - ✅ Position should not change

3. **Drag Children:**
   - Drag Region inside AWS Account
   - Move Region around inside
   - ✅ Should stay inside parent
   - ✅ No jumping or random movement

4. **Remove from Parent:**
   - Drag Region outside AWS Account
   - ✅ Should be removed from parent
   - ✅ Should maintain position
   - ✅ Parent size should be preserved

## Related Files

- `src/core/store.ts`: Position conversion in `updateNode`, position preservation in `moveNode`, `moveNodes`, `resizeNode`
- `src/App.tsx`: Interaction protection, position handling in `onNodeDragStop`, `onDrop`, `onNodesChange`

---

**Last Updated**: 2024
**Version**: 1.0.0
