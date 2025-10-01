import React from 'react';
import Layout from '../components/Layout';
import PostList from '../components/PostList';
import { posts } from '../data/posts';

const BlogHome = () => {
  return (
    <Layout>
      <div className="px-4 py-6 sm:px-0">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Latest Posts</h1>
        <PostList posts={posts} />
      </div>
    </Layout>
  );
};

export default BlogHome;