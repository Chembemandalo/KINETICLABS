import React from 'react';
import { useInViewAnimation } from '../hooks/useInViewAnimation';

interface Project {
  name: string;
  description: string;
  image: string;
}

const projectsData: Project[] = [
  {
    name: "evr",
    description: "From idea to millions raised for a web3 AI product",
    image: "https://motionsites.ai/assets/hero-evr-ventures-preview-DZxeVFEX.gif"
  },
  {
    name: "Automation Machines",
    description: "Streamlining industrial automation processes",
    image: "https://motionsites.ai/assets/hero-automation-machines-preview-DlTveRIN.gif"
  },
  {
    name: "xPortfolio",
    description: "Modern portfolio management platform",
    image: "https://motionsites.ai/assets/hero-xportfolio-preview-D4A8maiC.gif"
  }
];

function ProjectItem({ project, index }: { project: Project; index: number }) {
  const { ref, isInView } = useInViewAnimation();

  return (
    <div 
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`flex flex-col gap-6 ${isInView ? 'animate-fade-in-up' : 'opacity-0'}`}
      style={{ animationDelay: '0.1s' }}
    >
      {/* Text block offset left */}
      <div className="ml-10 md:ml-28">
        <h3 className="font-serif italic font-semibold text-2xl md:text-3xl text-[#051A24]">
          {project.name}
        </h3>
        <p className="text-sm md:text-base text-[#051A24]/70 mt-2">
          {project.description}
        </p>
      </div>
      
      {/* Full-width image below */}
      <div className="w-full aspect-[16/10] overflow-hidden rounded-2xl shadow-lg relative bg-neutral-100">
        <img 
          src={project.image} 
          alt={project.name}
          className="w-full h-full object-cover select-none"
          loading="lazy"
        />
      </div>
    </div>
  );
}

export function ProjectsSection() {
  return (
    <section id="projects" className="max-w-[1200px] mx-auto px-6 py-16 flex flex-col gap-16 md:gap-20 bg-white">
      {projectsData.map((project, index) => (
        <ProjectItem key={index} project={project} index={index} />
      ))}
    </section>
  );
}
