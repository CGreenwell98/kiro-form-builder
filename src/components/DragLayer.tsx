import { useDragLayer } from 'react-dnd';
import { FormElementType } from '../types';
import './DragLayer.css';

interface DragItem {
  elementType: FormElementType;
  icon: string;
  label: string;
  description?: string;
}

function getItemStyles(initialOffset: any, currentOffset: any) {
  if (!initialOffset || !currentOffset) {
    return {
      display: 'none',
    };
  }

  const { x, y } = currentOffset;

  const transform = `translate(${x}px, ${y}px)`;
  return {
    transform,
    WebkitTransform: transform,
  };
}

export function DragLayer() {
  const {
    itemType,
    isDragging,
    item,
    initialOffset,
    currentOffset,
  } = useDragLayer((monitor) => ({
    item: monitor.getItem() as DragItem,
    itemType: monitor.getItemType(),
    initialOffset: monitor.getInitialSourceClientOffset(),
    currentOffset: monitor.getSourceClientOffset(),
    isDragging: monitor.isDragging(),
  }));

  function renderItem() {
    if (itemType === 'form-element' && item) {
      return (
        <div className="drag-preview">
          <div className="drag-preview-icon">{item.icon}</div>
          <div className="drag-preview-content">
            <span className="drag-preview-label">{item.label}</span>
            {item.description && (
              <span className="drag-preview-description">{item.description}</span>
            )}
          </div>
          <div className="drag-preview-indicator">
            <span className="drag-arrow">↓</span>
          </div>
        </div>
      );
    }
    return null;
  }

  if (!isDragging) {
    return null;
  }

  return (
    <div className="drag-layer">
      <div style={getItemStyles(initialOffset, currentOffset)}>
        {renderItem()}
      </div>
    </div>
  );
}