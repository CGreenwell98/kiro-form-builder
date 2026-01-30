import React from 'react';
import { useDrag, useDrop } from 'react-dnd';

const SimpleDragElement: React.FC<{ elementType: string }> = ({ elementType }) => {
  const [{ isDragging }, drag] = useDrag({
    type: 'form-element',
    item: { elementType },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  });

  return (
    <div
      ref={drag}
      style={{
        padding: '12px',
        margin: '8px',
        backgroundColor: isDragging ? '#f0f0f0' : '#e0e0e0',
        border: '1px solid #ccc',
        cursor: 'grab',
        opacity: isDragging ? 0.5 : 1,
      }}
    >
      {elementType} {isDragging ? '(dragging)' : ''}
    </div>
  );
};

const SimpleDropZone: React.FC = () => {
  const [{ isOver }, drop] = useDrop({
    accept: 'form-element',
    drop: (item: { elementType: string }) => {
      console.log('Dropped element:', item.elementType);
      alert(`Dropped: ${item.elementType}`);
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
      Drop form elements here! {isOver ? '(hovering)' : ''}
    </div>
  );
};

export const SimpleDragTest: React.FC = () => {
  return (
    <div style={{ padding: '20px' }}>
      <h2>Simple Form Element Drag Test</h2>
      <p>Testing the exact same drag/drop types as the form builder:</p>
      
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
        <SimpleDragElement elementType="text-field" />
        <SimpleDragElement elementType="text-area" />
        <SimpleDragElement elementType="button" />
      </div>
      
      <SimpleDropZone />
      
      <div style={{ marginTop: '20px', padding: '16px', backgroundColor: '#f8f9fa', border: '1px solid #dee2e6' }}>
        <h3>Debug Info:</h3>
        <p>Open browser console to see drag/drop events</p>
        <p>If this works but the main app doesn't, there's an issue with the complex components</p>
      </div>
    </div>
  );
};