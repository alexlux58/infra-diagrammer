// ============================================================================
// COLLABORATION PANEL
// ============================================================================

import React, { useState } from 'react';
import {
  Users,
  Link,
  Copy,
  Check,
  Wifi,
  WifiOff,
  LogIn,
  LogOut,
  Circle,
  ExternalLink,
} from 'lucide-react';
import { useCollaboration, CollaborationManager } from '@/core/collaboration';
import { cn } from '@/lib/utils';

// ============================================================================
// USER AVATAR COMPONENT
// ============================================================================

interface UserAvatarProps {
  name: string;
  color: string;
  isOnline: boolean;
  size?: 'sm' | 'md';
}

function UserAvatar({ name, color, isOnline, size = 'md' }: UserAvatarProps) {
  const initials = name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
  
  return (
    <div className="relative">
      <div
        className={cn(
          'flex items-center justify-center rounded-full font-medium text-white',
          size === 'sm' ? 'w-6 h-6 text-xs' : 'w-8 h-8 text-sm'
        )}
        style={{ backgroundColor: color }}
      >
        {initials}
      </div>
      <span
        className={cn(
          'absolute bottom-0 right-0 rounded-full border-2 border-slate-800',
          size === 'sm' ? 'w-2 h-2' : 'w-2.5 h-2.5',
          isOnline ? 'bg-green-500' : 'bg-slate-500'
        )}
      />
    </div>
  );
}

// ============================================================================
// MAIN COLLABORATION PANEL
// ============================================================================

export function CollaborationPanel() {
  const [userName, setUserName] = useState('');
  const [roomId, setRoomId] = useState('');
  const [copied, setCopied] = useState(false);
  
  const {
    isConnected,
    isConnecting,
    localUser,
    remoteUsers,
    error,
    connect,
    disconnect,
    getRoomLink,
    generateRoomId,
  } = useCollaboration();
  
  const handleConnect = () => {
    if (!userName.trim()) {
      alert('Please enter your name');
      return;
    }
    
    const room = roomId.trim() || generateRoomId();
    setRoomId(room);
    
    connect({
      serverUrl: 'wss://your-websocket-server.com', // Configure your server
      roomId: room,
      userName: userName.trim(),
    });
  };
  
  const handleCopyLink = () => {
    const link = getRoomLink();
    if (link) {
      navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };
  
  const handleCreateRoom = () => {
    setRoomId(generateRoomId());
  };
  
  const remoteUsersList = Array.from(remoteUsers.values());
  
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-3 border-b border-slate-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-400" />
            <h3 className="text-sm font-semibold text-slate-200">Collaboration</h3>
          </div>
          <div className="flex items-center gap-1">
            {isConnected ? (
              <span className="flex items-center gap-1 text-xs text-green-400">
                <Wifi className="w-3 h-3" />
                Connected
              </span>
            ) : (
              <span className="flex items-center gap-1 text-xs text-slate-500">
                <WifiOff className="w-3 h-3" />
                Offline
              </span>
            )}
          </div>
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {!isConnected ? (
          // Connection Form
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Your Name
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="Enter your name"
                className="w-full px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
            
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">
                Room ID
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  placeholder="Enter or generate room ID"
                  className="flex-1 px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-purple-500"
                />
                <button
                  onClick={handleCreateRoom}
                  className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition-colors"
                  title="Generate new room"
                >
                  New
                </button>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Leave empty to create a new room
              </p>
            </div>
            
            {error && (
              <div className="p-2 bg-red-500/10 border border-red-500/30 rounded-lg">
                <p className="text-xs text-red-300">{error}</p>
              </div>
            )}
            
            <button
              onClick={handleConnect}
              disabled={isConnecting || !userName.trim()}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-purple-500 hover:bg-purple-600 disabled:opacity-50 text-white text-sm font-medium rounded-lg transition-colors"
            >
              {isConnecting ? (
                'Connecting...'
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  Join Room
                </>
              )}
            </button>
            
            <div className="pt-4 border-t border-slate-700">
              <h4 className="text-xs font-medium text-slate-400 mb-2">
                How it works
              </h4>
              <ul className="space-y-2 text-xs text-slate-500">
                <li className="flex items-start gap-2">
                  <Circle className="w-1.5 h-1.5 mt-1.5 flex-shrink-0 text-purple-400" />
                  Enter your name to identify yourself
                </li>
                <li className="flex items-start gap-2">
                  <Circle className="w-1.5 h-1.5 mt-1.5 flex-shrink-0 text-purple-400" />
                  Create a new room or join an existing one
                </li>
                <li className="flex items-start gap-2">
                  <Circle className="w-1.5 h-1.5 mt-1.5 flex-shrink-0 text-purple-400" />
                  Share the room link with collaborators
                </li>
                <li className="flex items-start gap-2">
                  <Circle className="w-1.5 h-1.5 mt-1.5 flex-shrink-0 text-purple-400" />
                  Changes sync automatically in real-time
                </li>
              </ul>
            </div>
          </div>
        ) : (
          // Connected View
          <div className="space-y-4">
            {/* Room Info */}
            <div className="p-3 bg-slate-800/50 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-slate-400">Room</span>
                <button
                  onClick={handleCopyLink}
                  className="flex items-center gap-1 text-xs text-purple-400 hover:text-purple-300"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>
              <code className="text-xs text-slate-300 font-mono break-all">
                {roomId}
              </code>
            </div>
            
            {/* Current User */}
            {localUser && (
              <div>
                <h4 className="text-xs font-medium text-slate-400 mb-2">You</h4>
                <div className="flex items-center gap-3 p-2 bg-slate-800/50 rounded-lg">
                  <UserAvatar
                    name={localUser.name}
                    color={localUser.color}
                    isOnline={true}
                  />
                  <div className="flex-1">
                    <p className="text-sm text-slate-200">{localUser.name}</p>
                    <p className="text-xs text-slate-500">Connected</p>
                  </div>
                </div>
              </div>
            )}
            
            {/* Remote Users */}
            <div>
              <h4 className="text-xs font-medium text-slate-400 mb-2">
                Collaborators ({remoteUsersList.length})
              </h4>
              {remoteUsersList.length === 0 ? (
                <div className="p-4 text-center">
                  <Users className="w-8 h-8 mx-auto mb-2 text-slate-600" />
                  <p className="text-xs text-slate-500">
                    No other collaborators yet
                  </p>
                  <p className="text-xs text-slate-600 mt-1">
                    Share the room link to invite others
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {remoteUsersList.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-3 p-2 bg-slate-800/50 rounded-lg"
                    >
                      <UserAvatar
                        name={user.name}
                        color={user.color}
                        isOnline={user.isOnline}
                      />
                      <div className="flex-1">
                        <p className="text-sm text-slate-200">{user.name}</p>
                        <p className="text-xs text-slate-500">
                          {user.isOnline
                            ? 'Online'
                            : `Last seen ${new Date(user.lastSeen).toLocaleTimeString()}`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            
            {/* Disconnect Button */}
            <button
              onClick={disconnect}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Leave Room
            </button>
          </div>
        )}
      </div>
      
      {/* Footer Note */}
      <div className="p-3 border-t border-slate-700">
        <p className="text-xs text-slate-500 text-center">
          Real-time sync requires WebSocket server
        </p>
      </div>
    </div>
  );
}
