import React from 'react';
import { Link } from 'react-router-dom';

const PostCard = ({ post }) => {
  return (
    <div className="bg-white overflow-hidden shadow rounded-lg">
      <div className="p-6">
        <h3 className="text-lg font-medium text-gray-900">
          <Link to={`/post/${post.id}`} className="hover:text-blue-600">{post.title}</Link>
        </h3>
        <p className="mt-2 text-sm text-gray-600">{post.excerpt}</p>
        <div className="mt-4 flex items-center">
          <span className="text-sm text-gray-500">{post.author} • {post.date}</span>
        </div>
        <div className="mt-2 flex flex-wrap">
          {post.tags.map((tag, index) => (
            <span key={index} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mr-2 mb-2">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PostCard;