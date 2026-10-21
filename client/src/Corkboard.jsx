import React, { useState, useCallback, useEffect, useMemo } from 'react';
import ReactFlow, { addEdge, applyNodeChanges, applyEdgeChanges, Background, Controls, Handle, Position } from 'reactflow';
import 'reactflow/dist/style.css';
import axios from 'axios';

const EditableNode = ({ data, id }) => {
  return (
    <div style={{ background: '#eb50aa', padding: '10px', borderRadius: '8px', border: '1px solid #d44273', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', minWidth: '150px' }}>
      <Handle type="target" position={Position.Top} />
      <textarea 
        defaultValue={data.label} 
        onChange={(e) => data.onChange(id, e.target.value)}
        style={{ background: 'transparent', border: 'none', outline: 'none', resize: 'none', width: '100%', height: '60px', fontFamily: 'inherit', color: '#333' }}
        placeholder="Type idea here..."
      />
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
};

export default function Corkboard({ documentUrl }) {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);

  // Register the custom node type
  const nodeTypes = useMemo(() => ({ editable: EditableNode }), []);

  // Update text in state when user types
  const updateNodeText = useCallback((id, newText) => {
    setNodes((nds) => nds.map((node) => {
      if (node.id === id) {
        node.data = { ...node.data, label: newText };
      }
      return node;
    }));
  }, []);

  useEffect(() => {
    if (!documentUrl) return;
    const fetchBoard = async () => {
      const response = await axios.get(`http://localhost:5000/api/corkboard?documentUrl=${documentUrl}`);
      const fetchedNodes = response.data.nodes || [];
      const nodesWithUpdater = fetchedNodes.map(n => ({
        ...n,
        type: 'editable',
        data: { ...n.data, onChange: updateNodeText }
      }));
      setNodes(nodesWithUpdater);
      setEdges(response.data.edges || []);
    };
    fetchBoard();
  }, [documentUrl, updateNodeText]);

  const onNodesChange = useCallback((changes) => setNodes((nds) => applyNodeChanges(changes, nds)), []);
  const onEdgesChange = useCallback((changes) => setEdges((eds) => applyEdgeChanges(changes, eds)), []);
  const onConnect = useCallback((connection) => setEdges((eds) => addEdge(connection, eds)), []);

  const saveBoard = async () => {
    await axios.post('http://localhost:5000/api/corkboard', { documentUrl, nodes, edges });
    alert('Corkboard saved!');
  };

  const addNote = () => {
    const newNode = {
      id: `note-${Date.now()}`,
      type: 'editable',
      position: { x: Math.random() * 250, y: Math.random() * 250 },
      data: { label: '', onChange: updateNodeText },
    };
    setNodes((nds) => nds.concat(newNode));
  };

  return (
    <div style={{ height: '600px', border: '1px solid #f8bbd0', position: 'relative', borderRadius: '12px', background: '#fff' }}>
      <div style={{ position: 'absolute', zIndex: 4, top: 10, left: 10 }}>
        <button onClick={addNote} style={{ marginRight: '10px', padding: '0.5rem 1rem', background: '#f06292', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>+ Add Idea</button>
        <button onClick={saveBoard} style={{ padding: '0.5rem 1rem', background: '#fff', color: '#f06292', border: '2px solid #f06292', borderRadius: '6px', cursor: 'pointer' }}>Save Board</button>
      </div>
      <ReactFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange} onConnect={onConnect} nodeTypes={nodeTypes} fitView>
        <Background color="#f8bbd0" gap={16} />
        <Controls />
      </ReactFlow>
    </div>
  );
}