import React, { useRef } from 'react';
import { useDrag, useDrop } from 'react-dnd';

interface DragItem {
  type: string;
  id: string;
}

const DragSource: React.FC = () => {
  const [{ isDragging }, drag] = useDrag({
    type: 'test-item',
    item: { type: 'test-item', id: 'test-1' },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    begin: () => {
      console.log('🚀 Test drag started');
    },
    end: (_, monitor) => {
      console.log('🏁 Test drag ended, didDrop:', monitor.didDrop());
    },
  });

  return (
    <div
      ref={drag}
      style={{
        padding: '16px',
        margin: '8px',
        backgroundColor: isDragging ? '#f0f0f0' : '#e0e0e0',
        border: '1px solid #ccc',
        cursor: 'grab',
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      Drag me! {isDragging ? '(dragging)' : ''}
    </div>
  );
};

const DropTarget: React.FC = () => {
  const [{ isOver }, drop] = useDrop({
    accept: 'test-item',
    drop: (item: DragItem) => {
      console.log('🎯 Test dropped:', item);
      alert('Drop successful!');
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
    }),
  });

  return (
    <div
      ref={drop}
      style={{
        padding: '32px',
        margin: '16px',
        backgroundColor: isOver ? '#d4edda' : '#f8f9fa',
        border: '2px dashed #6c757d',
        minHeight: '100px',
        textAlign: 'center',
      }}
    >
      Drop here! {isOver ? '(hovering)' : ''}
    </div>
  );
};

export const DragDropTest: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h2>Drag and Drop Test</h2>
      <p>This is a simple test to verify drag and drop is working.</p>
      <DragSource />
      <DropTarget />
      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#f8f9fa', border: '1px solid #dee2e6' }}>
        <h3>Instructions:</h3>
        <ol>
          <li>Try to drag the gray box above</li>
          <li>Drop it on the dashed area</li>
          <li>Check the browser console for debug messages</li>
          <li>If this works, the issue is in the form builder components</li>
        </ol>
      </div>
    </div>
  );
};