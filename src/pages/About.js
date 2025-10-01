import React from 'react';
import Layout from '../components/Layout';

const About = () => {
  return (
    <Layout>
      <div className="max-w-3xl mx-auto px-4 py-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">About Us</h1>
        <p className="text-gray-700 mb-4">
          Welcome to My Blog! This is a simple blog built with React.
        </p>
        <p className="text-gray-700">
          We share thoughts, tutorials, and insights on various topics.
        </p>
      </div>
    </Layout>
  );
};

export default About;