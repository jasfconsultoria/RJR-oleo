import React from 'react';
import { motion } from 'framer-motion';
import { LogIn } from 'lucide-react';

const LandingHeader = () => (
  <header className="landing-header">
    <motion.div
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="header-actions"
    >
      <a
        className="access-button"
        href="https://rjroleo.com/app/login"
      >
        <LogIn size={18} />
        Acessar Sistema
      </a>
    </motion.div>
  </header>
);

export default LandingHeader;
