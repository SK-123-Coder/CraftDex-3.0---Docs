// Dependencies
import { useState } from "react";

// Topics list and links
const docsTree = [
    {
        id:1,
        title:'CraftDex',
        children:[
            {
                id:1,
                title:'Introduction',
                file:'craftdex/IntroductionOfCraftdex.md'
            },{
                id:2,
                title:'Technology',
                file:'craftdex/TechnologyOfCraftdex.md'
            },{
                id:3,
                title:'Tools & Service',
                file:'craftdex/Tools&ServicesOfCraftdex.md'
            },{
                id:4,
                title:'Usecase',
                file:'craftdex/UsecaseOfCraftdex.md'
            }
        ]
    },{
        id:2,
        title:'Image to PDF Converter',
        children:[
            {
                id:1,
                title:'Introduction',
                file:'imagetopdf/IntroductionOfITPC.md'
            },{
                id:2,
                title:'Technology',
                file:'imagetopdf/TechnologyOfITPC.md'
            },{
                id:3,
                title:'Usecase',
                file:'imagetopdf/UsecaseOfITPC.md'
            }
        ]
    },{
        id:3,
        title:'DexOne',
        children:[
            {
                id:1,
                title:'Introduction',
                file:'dexone/IntroductionOfDexone.md'
            },{
                id:2,
                title:'Technology',
                file:'dexone/TechnologyOfDexone.md'
            },{
                id:3,
                title:'Usecase',
                file:'dexone/UsecaseOfDexone.md'
            }
        ]
    },{
        id:4,
        title:'FAQ',
        file:'faq/faq.md'
    }
]

// Recursive tree find inner child and properties
function TreeNode({ node, onSelectFile, activeFile, setActiveSection }) {
  const [open, setOpen] = useState(false);

  const hasChildren = node.children && node.children.length > 0;
  const isActive = activeFile === node.file;

  const handleClick = () => {
    if (node.file) {
      onSelectFile(node.file);
      setActiveSection(node.section || node.id);
    }

    if (hasChildren) {
      setOpen((prev) => !prev);
    }

  };

  return (
    <li>
      <div
        onClick={handleClick}
        className={`
          flex items-center gap-2
          cursor-pointer
          rounded-md
          px-3 py-2
          transition-all duration-200
          hover:bg-[#10203D]
          ${
            isActive
              ? "bg-blue-600 text-white"
              : "text-gray-300"
          }
        `}
      >
        <span
          className={`transition-transform duration-200 ${
            open ? "rotate-90" : ""
          }`}
        >
          {hasChildren ? "▶" : "•"}
        </span>

        <span>{node.title}</span>
      </div>

      <div
        className={`
          overflow-hidden
          transition-all
          duration-300
          ${
            open
              ? "max-h-[500px] opacity-100"
              : "max-h-0 opacity-0"
          }
        `}
      >
        {hasChildren && (
          <ul className="ml-5 border-l border-[#1B2B45] pl-3">
            {node.children.map((child) => (
              <TreeNode
                key={`${node.id}-${child.id}`}
                node={child}
                onSelectFile={onSelectFile}
                activeFile={activeFile}
                setActiveSection={setActiveSection}
              />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

function TopicsSection({ onSelectFile, activeFile, isOn, setActiveSection }){

    return(
        <div
        className={`overflow-hidden border border-[#3e4858] w-full max-w-[300px] text-white h-full pt-18 px-6 ${isOn ? "block min-w-full md:hidden" : "hidden md:block"}`}
        >

            <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold">Start</h2>
            </div>

            <ul className="space-y-1">
                {docsTree.map((item) => (
                <TreeNode
                    key={item.id}
                    node={item}
                    onSelectFile={onSelectFile}
                    activeFile={activeFile}
                    setActiveSection={setActiveSection}
                />
                ))}
            </ul>

        </div>
    )
}

export default TopicsSection;