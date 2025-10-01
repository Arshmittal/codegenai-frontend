import React, { useState, useRef, useEffect } from 'react';
import { 
  Send, 
  Code, 
  Play, 
  Eye, 
  Download, 
  Settings, 
  Zap, 
  Brain, 
  FileCode,
  Menu,
  X,
  ArrowLeft,
  Copy,
  Check
} from 'lucide-react';
import { Sandpack } from "@codesandbox/sandpack-react";

const AIBuilderPage = () => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'assistant',
      content: "I'd love to help you create something amazing! However, \"dsd\" doesn't give me much to work with.\n\nWhat kind of app or website would you like to build? Here are some ideas to get you started:\n\n• Landing page - For a business, product, or personal brand\n• Dashboard - To display data and analytics\n• E-commerce site - Online store with shopping cart\n• Portfolio - Showcase your work and skills\n• Todo app - Task management application\n• Weather app - Current weather and forecasts\n• Blog platform - Content management system\n• Chat application - Real-time messaging\n\nJust describe what you have in mind, and I'll start building it for you!",
      timestamp: new Date()
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('preview');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [generatedCode, setGeneratedCode] = useState('');
  const [generatedFiles, setGeneratedFiles] = useState({});
  const [selectedFilePath, setSelectedFilePath] = useState('');
  const [copied, setCopied] = useState(false);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendEvent = async (path, payload) => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`https://codegen-backend-ww10.onrender.com${path}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token || ''}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload || {})
      });
    } catch (e) {
      console.warn('Event emit failed:', e);
    }
  };

  const consumeStream = async (promptText, controller, progressMsgId) => {
    const token = localStorage.getItem('token');
    const res = await fetch('https://codegen-backend-ww10.onrender.com/generate/stream', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token || ''}`,
        'Content-Type': 'application/json',
        'Accept': 'text/event-stream'
      },
      body: JSON.stringify({ app_description: promptText, app_type: 'react' }),
      signal: controller.signal
    });

    if (!res.ok || !res.body) {
      throw new Error('Stream request failed');
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const chunks = buffer.split('\n\n');
      buffer = chunks.pop() || '';

      for (const raw of chunks) {
        const lines = raw.split('\n');
        let eventType = '';
        let dataLine = '';
        for (const line of lines) {
          if (line.startsWith('event:')) eventType = line.replace('event:','').trim();
          if (line.startsWith('data:')) dataLine = line.substring(5).trim();
        }
        if (eventType === 'progress') {
          setMessages(prev => prev.map(m => m.id === progressMsgId ? { ...m, content: dataLine, timestamp: new Date() } : m));
        } else if (eventType === 'done') {
          try {
            const payload = JSON.parse(dataLine);
            setMessages(prev => prev.filter(m => m.id !== progressMsgId));
            if (payload.files && typeof payload.files === 'object') {
              setGeneratedFiles(payload.files);
              const defaultFile = payload.files['src/App.js'] ? 'src/App.js' : Object.keys(payload.files)[0] || '';
              setSelectedFilePath(defaultFile);
              setGeneratedCode('');
              const fileCount = Object.keys(payload.files).length;
              const pageCount = Object.keys(payload.files).filter(f => f.startsWith('src/pages/')).length;
              const componentCount = Object.keys(payload.files).filter(f => f.startsWith('src/components/')).length;
              setMessages(prev => [...prev, { 
                id: Date.now() + 4, 
                type: 'assistant', 
                content: `✅ Your ${payload.structure?.description || 'app'} is ready!\n\n📁 Generated ${fileCount} files:\n• ${pageCount} pages\n• ${componentCount} components\n\nYou can explore the files in the Code tab.`, 
                timestamp: new Date() 
              }]);
            } else if (payload.generated_code) {
              setGeneratedFiles({});
              setSelectedFilePath('');
              setGeneratedCode(payload.generated_code);
              setMessages(prev => [...prev, { 
                id: Date.now() + 4, 
                type: 'assistant', 
                content: '📄 Generated single document. You can view it in the Code tab.', 
                timestamp: new Date() 
              }]);
            }
          } catch (_) {
            setMessages(prev => prev.map(m => m.id === progressMsgId ? { ...m, content: '⚠️ Finished, but failed to parse result.', timestamp: new Date() } : m));
          }
        } else if (eventType === 'error') {
          setMessages(prev => prev.map(m => m.id === progressMsgId ? { ...m, content: '❌ Error during generation.', timestamp: new Date() } : m));
        }
      }
    }
  };

  const callNonStreamFallback = async (promptText, controller, statusMessageId, progressMsgId) => {
    const token = localStorage.getItem('token');
    const res = await fetch('https://codegen-backend-ww10.onrender.com/generate', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token || ''}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ app_description: promptText, app_type: 'react' }),
      signal: controller.signal
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || 'Failed to generate code');
    }

    const data = await res.json();
    setMessages(prev => prev.filter(m => m.id !== statusMessageId && m.id !== progressMsgId));

    if (data.files && typeof data.files === 'object') {
      setGeneratedFiles(data.files);
      const defaultFile = data.files['src/App.js'] ? 'src/App.js' : Object.keys(data.files)[0] || '';
      setSelectedFilePath(defaultFile);
      setGeneratedCode('');
      setMessages(prev => [...prev, { id: Date.now() + 6, type: 'assistant', content: data.structure?.description || 'Your app is ready.', timestamp: new Date() }]);
    } else if (data.generated_code) {
      setGeneratedFiles({});
      setSelectedFilePath('');
      setGeneratedCode(data.generated_code);
      setMessages(prev => [...prev, { id: Date.now() + 6, type: 'assistant', content: 'Generated single document.', timestamp: new Date() }]);
    } else {
      throw new Error('Unexpected response format');
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      id: Date.now(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    const statusMessageId = Date.now() + 1;
    const progressMsgId = Date.now() + 2;
    setMessages(prev => [
      ...prev,
      { id: statusMessageId, type: 'assistant', content: 'Got it — starting code generation...', timestamp: new Date() },
      { id: progressMsgId, type: 'assistant', content: 'Connecting...', timestamp: new Date() }
    ]);

    sendEvent('/events/codegen', { prompt: userMessage.content });

    const streamController = new AbortController();
    const fallbackController = new AbortController();
    const streamTimeoutId = setTimeout(() => streamController.abort(), 300000);

    try {
      await consumeStream(userMessage.content, streamController, progressMsgId);
      setMessages(prev => prev.filter(m => m.id !== statusMessageId));
    } catch (err) {
      console.error('Stream generate error:', err);
      clearTimeout(streamTimeoutId);

      if (err && (err.name === 'AbortError' || String(err).includes('aborted'))) {
        const fallbackTimeoutId = setTimeout(() => fallbackController.abort(), 120000);
        try {
          await callNonStreamFallback(userMessage.content, fallbackController, statusMessageId, progressMsgId);
          clearTimeout(fallbackTimeoutId);
          return;
        } catch (fallbackErr) {
          clearTimeout(fallbackTimeoutId);
          console.error('Fallback error:', fallbackErr);
          setMessages(prev => prev.map(m => m.id === progressMsgId ? { ...m, content: 'Generation timed out. Please try again.' } : m));
        }
      } else {
        setMessages(prev => prev.map(m => m.id === progressMsgId ? { ...m, content: 'Sorry, generation failed. Please try again.' } : m));
      }
    } finally {
      clearTimeout(streamTimeoutId);
      setIsLoading(false);
    }
  };

  const copyCode = async () => {
    try {
      const content = selectedFilePath && generatedFiles[selectedFilePath]
        ? generatedFiles[selectedFilePath]
        : generatedCode;
      await navigator.clipboard.writeText(content || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy code:', err);
    }
  };

  const handlePreviewBuild = async () => {
    const fileCount = Object.keys(generatedFiles || {}).length;
    sendEvent('/events/preview-build', { fileCount });
  };

  const handleDeploy = async () => {
    const fileCount = Object.keys(generatedFiles || {}).length;
    sendEvent('/events/deploy', { fileCount });
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Helper function to prepare Sandpack files with Tailwind
// Helper function to prepare Sandpack files with Tailwind
// Helper function to prepare Sandpack files with Tailwind
const prepareSandpackFiles = () => {
  const files = { ...generatedFiles };

  // ✅ Inject Tailwind via public/index.html and fix CSS link
  if (!files["public/index.html"]) {
    files["public/index.html"] = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>React App</title>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body>
<div id="root"></div>
</body>
</html>`;
  } else {
    let html = files["public/index.html"];
    
    // Inject Tailwind script if it doesn't have it
    if (!html.includes("tailwindcss")) {
      html = html.replace(
        "</head>",
        '  <script src="https://cdn.tailwindcss.com"></script>\n</head>'
      );
    }
    
    // Remove any CSS link tags that point to src/index.css (CSS should be imported in JS)
    html = html.replace(/<link[^>]*href=["']\/src\/index\.css["'][^>]*>/gi, '');
    
    files["public/index.html"] = html;
  }

  // ✅ Keep any custom CSS
  if (files["src/index.css"] && !files["src/index.css"].includes("@import")) {
    // Keep original CSS, don't modify
  } else if (!files["src/index.css"]) {
    files["src/index.css"] = `/* Custom styles can go here */`;
  }

  // ✅ Ensure index.js imports index.css
  if (files["src/index.js"] && !files["src/index.js"].includes("./index.css")) {
    files["src/index.js"] = files["src/index.js"].replace(
      /import\s+['"].\/App['"];?/,
      (match) => `${match}\nimport './index.css';`
    );
  }

  // ✅ Convert for Sandpack
  return Object.fromEntries(
    Object.entries(files).map(([path, code]) => [`/${path}`, { code }])
  );
};

  const filePaths = Object.keys(generatedFiles || {});
  const pageFiles = filePaths.filter(p => p.startsWith('src/pages/'));
  const componentFiles = filePaths.filter(p => p.startsWith('src/components/'));
  const otherFiles = filePaths.filter(p => !p.startsWith('src/pages/') && !p.startsWith('src/components/'));

  const renderCodeContent = () => {
    if (selectedFilePath && generatedFiles[selectedFilePath]) {
      return generatedFiles[selectedFilePath];
    }
    return generatedCode;
  };

  return (
    <div className="h-screen bg-gray-900 flex overflow-hidden">
      {/* Left Sidebar - Chat Interface */}
      <div className={`${isSidebarCollapsed ? 'w-16' : 'w-96'} transition-all duration-300 bg-gray-800 border-r border-gray-700 flex flex-col`}>
        {/* Header */}
        <div className="p-4 border-b border-gray-700 flex items-center justify-between">
          {!isSidebarCollapsed && (
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Brain className="w-5 h-5 text-white" />
              </div>
              <span className="text-white font-semibold">AI Assistant</span>
            </div>
          )}
          <button
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="text-gray-400 hover:text-white transition-colors"
          >
            {isSidebarCollapsed ? <Menu className="w-5 h-5" /> : <X className="w-5 h-5" />}
          </button>
        </div>

        {!isSidebarCollapsed && (
          <>
            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-xs lg:max-w-sm px-4 py-3 rounded-lg ${
                      message.type === 'user'
                        ? 'bg-blue-500 text-white'
                        : 'bg-gray-700 text-gray-100'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    <p className={`text-xs mt-1 ${
                      message.type === 'user' ? 'text-blue-100' : 'text-gray-400'
                    }`}>
                      {formatTime(message.timestamp)}
                    </p>
                  </div>
                </div>
              ))}
              
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-gray-700 px-4 py-3 rounded-lg">
                    <div className="flex items-center space-x-2">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      </div>
                      <span className="text-gray-300 text-sm">Generating...</span>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 border-t border-gray-700">
              <div className="flex space-x-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                    }
                  }}
                  placeholder="Describe what you want to build..."
                  className="flex-1 bg-gray-700 text-white placeholder-gray-400 border border-gray-600 rounded-lg px-4 py-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                  disabled={isLoading}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={isLoading || !inputMessage.trim()}
                  className="bg-blue-500 hover:bg-blue-600 disabled:bg-gray-600 disabled:cursor-not-allowed text-white px-4 py-3 rounded-lg transition-colors flex items-center justify-center"
                >
                  <Send className="w-5 h-5" />
                </button>
              </div>
              <p className="text-gray-500 text-xs mt-2 text-center">
                Press Enter to send • Shift+Enter for new line
              </p>
            </div>
          </>
        )}
      </div>

      {/* Right Side - Code/Preview */}
      <div className="flex-1 flex flex-col">
        {/* Top Navigation */}
        <div className="bg-gray-800 border-b border-gray-700 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button className="text-gray-400 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-white text-lg font-semibold">Your Project</h1>
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="flex bg-gray-700 rounded-lg p-1">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                    activeTab === 'preview'
                      ? 'bg-blue-500 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  <Eye className="w-4 h-4 inline mr-1" />
                  Preview
                </button>
                <button
                  onClick={() => setActiveTab('code')}
                  className={`px-3 py-1 text-sm font-medium rounded transition-colors ${
                    activeTab === 'code'
                      ? 'bg-blue-500 text-white'
                      : 'text-gray-300 hover:text-white'
                  }`}
                >
                  <Code className="w-4 h-4 inline mr-1" />
                  Code
                </button>
              </div>
              
              <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700" onClick={handlePreviewBuild}>
                <Play className="w-5 h-5" />
              </button>
              <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700" onClick={handleDeploy}>
                <Download className="w-5 h-5" />
              </button>
              <button className="text-gray-400 hover:text-white transition-colors p-2 rounded-lg hover:bg-gray-700">
                <Settings className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden">
        {activeTab === "preview" ? (
  <div className="h-full bg-white">
    {filePaths.length > 0 ? (
      <Sandpack
        template="react"
        files={prepareSandpackFiles()}
        options={{
       
          wrapContent: true,
          editorHeight: 500,
          autorun: true,
        }}
        customSetup={{
          dependencies: {
            react: "^18.0.0",
            "react-dom": "^18.0.0",
            "react-router-dom": "^6.23.1",
          },
        }}
        theme="dark"
      />
    ) : generatedCode ? (
      <iframe
        srcDoc={
          generatedCode.includes("tailwindcss")
            ? generatedCode
            : generatedCode.replace(
                "<head>",
                `<head>\n    <script src="https://cdn.tailwindcss.com"></script>`
              )
        }
        className="w-full h-full border-none"
        title="Preview"
        sandbox="allow-scripts allow-same-origin"
      />
    ) : (
      <div className="h-full flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
            <Zap className="w-12 h-12 text-gray-400" />
          </div>
          <h3 className="text-gray-600 text-lg font-medium mb-2">
            Ready to Build
          </h3>
          <p className="text-gray-500 text-sm max-w-sm mx-auto">
            Describe your project in the chat, and I'll generate a live preview here
          </p>
        </div>
      </div>
    )}
  </div>
) : (
            <div className="h-full bg-gray-900 text-gray-100 relative flex">
              {/* Files Tree */}
              <div className="w-64 border-r border-gray-800 bg-gray-925 p-4 overflow-y-auto">
                {filePaths.length === 0 && !generatedCode && (
                  <div className="text-gray-500 text-sm">No files yet</div>
                )}

                {pageFiles.length > 0 && (
                  <div className="mb-4">
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-2">pages</div>
                    <ul className="space-y-1">
                      {pageFiles.map(fp => (
                        <li key={fp}>
                          <button
                            className={`w-full text-left text-sm px-2 py-1 rounded ${selectedFilePath === fp ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                            onClick={() => setSelectedFilePath(fp)}
                          >
                            {fp.replace('src/pages/', '')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {componentFiles.length > 0 && (
                  <div className="mb-4">
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-2">components</div>
                    <ul className="space-y-1">
                      {componentFiles.map(fp => (
                        <li key={fp}>
                          <button
                            className={`w-full text-left text-sm px-2 py-1 rounded ${selectedFilePath === fp ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                            onClick={() => setSelectedFilePath(fp)}
                          >
                            {fp.replace('src/components/', '')}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {otherFiles.length > 0 && (
                  <div className="mb-2">
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-2">other</div>
                    <ul className="space-y-1">
                      {otherFiles.map(fp => (
                        <li key={fp}>
                          <button
                            className={`w-full text-left text-sm px-2 py-1 rounded ${selectedFilePath === fp ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                            onClick={() => setSelectedFilePath(fp)}
                          >
                            {fp}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {generatedCode && (
                  <div className="mt-4">
                    <div className="text-gray-400 text-xs uppercase tracking-wider mb-2">single document</div>
                    <button
                      className={`w-full text-left text-sm px-2 py-1 rounded ${!selectedFilePath ? 'bg-gray-800 text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'}`}
                      onClick={() => setSelectedFilePath('')}
                    >
                      generated.html
                    </button>
                  </div>
                )}
              </div>

              {/* Code Viewer */}
              <div className="flex-1 relative">
                <div className="absolute top-4 right-4 z-10 flex gap-2">
                
                  <button
                    onClick={copyCode}
                    className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-2 rounded-lg text-sm flex items-center space-x-2 border border-gray-600"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-green-500" />
                        <span className="text-green-500">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <pre className="h-full p-6 overflow-auto text-sm">
                  <code className="text-gray-300">{renderCodeContent()}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIBuilderPage;