import React from 'react';
import { useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { posts } from '../data/posts';

const PostDetail = () => {
  const { id } = useParams();
  const post = posts.find(p => p.id === parseInt(id));

  if (!post) {
    return (
      <Layout>
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Post not found</h1>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <article className="max-w-3xl mx-auto px-4 py-6">
        <header className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{post.title}</h1>
          <div className="flex items-center text-sm text-gray-600">
            <span>{post.author}</span>
            <span className="mx-2">•</span>
            <span>{post.date}</span>
          </div>
          <div className="mt-4 flex flex-wrap">
            {post.tags.map((tag, index) => (
              <span key={index} className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 mr-2 mb-2">
                {tag}
              </span>
            ))}
          </div>
        </header>
        <div className="prose prose-lg">
          <p>{post.content}</p>
        </div>
      </article>
    </Layout>
  );
};

export default PostDetail;