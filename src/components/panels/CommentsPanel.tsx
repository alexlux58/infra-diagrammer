// ============================================================================
// COMMENTS PANEL
// ============================================================================

import React, { useState } from 'react';
import {
  MessageCircle,
  Plus,
  X,
  Check,
  Reply,
  Trash2,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { useGraphStore, type Comment } from '@/core/store';
import { cn } from '@/lib/utils';

// ============================================================================
// COMMENT ITEM COMPONENT
// ============================================================================

interface CommentItemProps {
  comment: Comment;
  onSelect?: () => void;
}

function CommentItem({ comment, onSelect }: CommentItemProps) {
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [editText, setEditText] = useState(comment.text);
  
  const updateComment = useGraphStore((state) => state.updateComment);
  const deleteComment = useGraphStore((state) => state.deleteComment);
  const resolveComment = useGraphStore((state) => state.resolveComment);
  const addReply = useGraphStore((state) => state.addReply);
  const selectNode = useGraphStore((state) => state.selectNode);
  const setInspectorNode = useGraphStore((state) => state.setInspectorNode);
  
  const handleSaveEdit = () => {
    updateComment(comment.id, editText);
    setIsEditing(false);
  };
  
  const handleAddReply = () => {
    if (replyText.trim()) {
      addReply(comment.id, replyText.trim(), 'User');
      setReplyText('');
      setIsReplying(false);
    }
  };
  
  const handleGoToNode = () => {
    if (comment.nodeId) {
      selectNode(comment.nodeId);
      setInspectorNode(comment.nodeId);
    }
  };
  
  return (
    <div className={cn(
      'p-3 rounded-lg border transition-colors',
      comment.resolved
        ? 'bg-slate-800/30 border-slate-700/50'
        : 'bg-slate-800/50 border-slate-700'
    )}>
      {/* Header */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          <button
            onClick={() => resolveComment(comment.id, !comment.resolved)}
            className={cn(
              'p-0.5 rounded transition-colors',
              comment.resolved ? 'text-green-400' : 'text-slate-500 hover:text-slate-300'
            )}
          >
            {comment.resolved ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Circle className="w-4 h-4" />
            )}
          </button>
          <span className="text-xs font-medium text-slate-400">{comment.author}</span>
          <span className="text-xs text-slate-600">
            {new Date(comment.createdAt).toLocaleDateString()}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {comment.nodeId && (
            <button
              onClick={handleGoToNode}
              className="p-1 text-slate-500 hover:text-slate-300 transition-colors"
              title="Go to node"
            >
              <MessageCircle className="w-3 h-3" />
            </button>
          )}
          <button
            onClick={() => deleteComment(comment.id)}
            className="p-1 text-slate-500 hover:text-red-400 transition-colors"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>
      </div>
      
      {/* Content */}
      {isEditing ? (
        <div className="space-y-2">
          <textarea
            value={editText}
            onChange={(e) => setEditText(e.target.value)}
            className="w-full px-2 py-1 bg-slate-900 border border-slate-600 rounded text-sm text-slate-200 resize-none focus:outline-none focus:ring-1 focus:ring-purple-500"
            rows={2}
          />
          <div className="flex gap-2">
            <button
              onClick={handleSaveEdit}
              className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600"
            >
              Save
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <p
          onClick={() => setIsEditing(true)}
          className={cn(
            'text-sm cursor-pointer',
            comment.resolved ? 'text-slate-500 line-through' : 'text-slate-300'
          )}
        >
          {comment.text}
        </p>
      )}
      
      {/* Replies */}
      {comment.replies.length > 0 && (
        <div className="mt-3 ml-4 space-y-2 border-l-2 border-slate-700 pl-3">
          {comment.replies.map((reply) => (
            <div key={reply.id} className="text-xs">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-medium text-slate-400">{reply.author}</span>
                <span className="text-slate-600">
                  {new Date(reply.createdAt).toLocaleDateString()}
                </span>
              </div>
              <p className="text-slate-400">{reply.text}</p>
            </div>
          ))}
        </div>
      )}
      
      {/* Reply Input */}
      {isReplying ? (
        <div className="mt-3 space-y-2">
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply..."
            className="w-full px-2 py-1 bg-slate-900 border border-slate-600 rounded text-sm text-slate-200 resize-none focus:outline-none focus:ring-1 focus:ring-purple-500"
            rows={2}
            autoFocus
          />
          <div className="flex gap-2">
            <button
              onClick={handleAddReply}
              disabled={!replyText.trim()}
              className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
            >
              Reply
            </button>
            <button
              onClick={() => setIsReplying(false)}
              className="px-2 py-1 text-xs text-slate-400 hover:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setIsReplying(true)}
          className="mt-2 flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
        >
          <Reply className="w-3 h-3" />
          Reply
        </button>
      )}
    </div>
  );
}

// ============================================================================
// MAIN COMMENTS PANEL
// ============================================================================

export function CommentsPanel() {
  const [newCommentText, setNewCommentText] = useState('');
  const [showResolved, setShowResolved] = useState(false);
  
  // Use the Map directly and convert outside the selector to avoid infinite loops
  const commentsMap = useGraphStore((state) => state.comments);
  const addComment = useGraphStore((state) => state.addComment);
  const inspectorNodeId = useGraphStore((state) => state.inspectorNodeId);
  
  // Convert map to array outside the selector
  const comments = React.useMemo(() => Array.from(commentsMap.values()), [commentsMap]);
  const filteredComments = comments.filter((c) => showResolved || !c.resolved);
  const unresolvedCount = comments.filter((c) => !c.resolved).length;
  
  const handleAddComment = () => {
    if (newCommentText.trim()) {
      addComment({
        nodeId: inspectorNodeId || undefined,
        text: newCommentText.trim(),
        author: 'User',
        resolved: false,
      });
      setNewCommentText('');
    }
  };
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-purple-400" />
            <h3 className="text-sm font-semibold text-slate-200">Comments</h3>
            {unresolvedCount > 0 && (
              <span className="px-1.5 py-0.5 text-xs bg-purple-500/20 text-purple-300 rounded">
                {unresolvedCount}
              </span>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-400">
            <input
              type="checkbox"
              checked={showResolved}
              onChange={(e) => setShowResolved(e.target.checked)}
              className="rounded bg-slate-800 border-slate-600"
            />
            Show resolved
          </label>
        </div>
        
        {/* New Comment Input */}
        <div className="space-y-2">
          <textarea
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            placeholder={inspectorNodeId ? 'Add comment to selected node...' : 'Add a general comment...'}
            className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 resize-none focus:outline-none focus:ring-2 focus:ring-purple-500"
            rows={2}
          />
          <button
            onClick={handleAddComment}
            disabled={!newCommentText.trim()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 disabled:hover:bg-purple-500 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Comment
          </button>
        </div>
      </div>
      
      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {filteredComments.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-slate-500">
            <MessageCircle className="w-8 h-8 mb-2 opacity-50" />
            <p className="text-sm">No comments yet</p>
          </div>
        ) : (
          filteredComments
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .map((comment) => (
              <CommentItem key={comment.id} comment={comment} />
            ))
        )}
      </div>
    </div>
  );
}
