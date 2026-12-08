import React from 'react';
import { motion } from 'framer-motion';

const LandingHero = () => (
  <main className="landing-hero">
    <motion.div
      initial={{ opacity: 0, y: -50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8 }}
      className="logo-container"
    >
      <img src="/rjr-oleo-logo.png" alt="Logo RJR Óleo" className="brand-logo" />
    </motion.div>

    <motion.p
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.4 }}
      className="hero-description"
    >
      A RJR Óleo é uma empresa especializada em coleta de óleo de fritura de origem animal e vegetal com operacaçoes nos estados do Pará, Tocantins e Maranhão.
    </motion.p>
  </main>
);

export default LandingHero;
