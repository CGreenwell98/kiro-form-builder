import React, { useState } from 'react';
import { useDrag, useDrop } from 'react-dnd';

interface DragItem {
  type: string;
  id: string;
}

function DraggableItem({ id, text }: { id: string; text: string }) {
  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'test-item',
    item: { id, type: 'test-item' },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  return (
    <div
      ref={drag}
      style={{
        opacity: isDragging ? 0.5 : 1,
        padding: '16px',
        margin: '8px',
        backgroundColor: '#f0f0f0',
        border: '1px solid #ccc',
        borderRadius: '4px',
        cursor: 'grab',
      }}
    >
      {text} {isDragging && '(dragging)'}
    </div>
  );
}

function DropZone({ onDrop }: { onDrop: (item: DragItem) => void }) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'test-item',
    drop: (item: DragItem) => {
      onDrop(item);
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  }));

  return (
    <div
      ref={drop}
      style={{
        minHeight: '200px',
        padding: '16px',
        margin: '8px',
        backgroundColor: isOver ? '#e6f3ff' : '#f9f9f9',
        border: '2px dashed #ccc',
        borderRadius: '4px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {isOver ? 'Drop here!' : 'Drag items here'}
    </div>
  );
}

export function DragDropDebug() {
  const [droppedItems, setDroppedItems] = useState<string[]>([]);

  const handleDrop = (item: DragItem) => {
    console.log('Item dropped:', item);
    setDroppedItems(prev => [...prev, item.id]);
  };

  return (
    <div style={{ padding: '20px' }}>
      <h2>Drag and Drop Debug Test</h2>
      
      <div style={{ display: 'flex', gap: '20px' }}>
        <div>
          <h3>Draggable Items</h3>
          <DraggableItem id="item1" text="Item 1" />
          <DraggableItem id="item2" text="Item 2" />
          <DraggableItem id="item3" text="Item 3" />
        </div>
        
        <div style={{ flex: 1 }}>
          <h3>Drop Zone</h3>
          <DropZone onDrop={handleDrop} />
          
          {droppedItems.length > 0 && (
            <div>
              <h4>Dropped Items:</h4>
              <ul>
                {droppedItems.map((itemId, index) => (
                  <li key={index}>{itemId}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}