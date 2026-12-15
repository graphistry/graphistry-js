import{m as re,u as te,g as ee}from"./index.full.esm.min-cIGZWaqi.js";import{e as r,r as c}from"./iframe-BYjhKh3I.js";import{G as t}from"./index-OCF8SsEw.js";import"./preload-helper-PPVm8Dsz.js";const de={title:"Graphistry: React style",component:t,tags:["autodocs"],parameters:{actions:{argTypesRegex:null}}},p={render:e=>r.createElement(t,{graphistryHost:se,...e,dataset:"Miserables",showSplashScreen:!0})},m={},se=ee(window.location,"https://hub.graphistry.com"),ae=ee(window.location,`${window.location.protocol}//${window.location.hostname}`),s={dataset:"Miserables",play:1,showSplashScreen:!0,graphistryHost:ae},f={render:e=>r.createElement(t,{...s,...e,showSplashScreen:!1})},ne=e=>{const[a,n]=c.useState(!1);return r.createElement("div",null,a?"...loaded!":"not loaded...",r.createElement(t,{...s,...e,onClientAPIConnected:()=>n(!0)}))},S={render:ne},b={render:e=>{const[a,n]=c.useState(void 0),l=(i,d)=>{console.log("onSelectionUpdate",i,d),n({v:d,err:(i||{}).message})};return r.createElement("div",null,`Selection: ${JSON.stringify(a)}`,r.createElement(t,{...s,...e,onSelectionUpdate:l}))}},h={render:e=>{const[a,n]=c.useState(void 0),l=(i,d)=>{console.log("onLabelsUpdate",i,d),n({v:d,err:i})};return r.createElement("div",null,`Labels: ${JSON.stringify(a)}`,r.createElement(t,{...s,...e,onLabelsUpdate:l}))}},y={render:e=>{const[a,n]=c.useState(0),l=()=>{console.log("onLabelsUpdate"),n(a+1)};return r.createElement("div",null,`Number of play completed: ${a}`,r.createElement(t,{...s,...e,onPlayUpdate:l}))}},C={render:e=>r.createElement(t,{...s,...e,play:0})},P={render:e=>r.createElement(t,{...s,...e,play:1})},w={render:e=>r.createElement(t,{...s,...e,containerStyle:{width:"100px",height:"100px",backgroundColor:"red",border:"4px dotted blue"},containerClassName:"",iframeClassName:"",iframeStyle:{width:"100%",height:"100%",border:"none"}})},L={render:e=>r.createElement(t,{...s,backgroundColor:"#f0f0f0",...e})},E={render:e=>r.createElement(t,{...s,labelOpacity:.5,labelColor:"magenta",labelBackground:"#ffffff",...e})},k={render:e=>r.createElement(t,{...s,pointSize:10,pointOpacity:.5,...e})},x={render:e=>r.createElement(t,{...s,edgeCurvature:.5,edgeOpacity:.5,showArrows:!1,...e})},G={render:e=>r.createElement(t,{...s,neighborhoodHighlight:"incoming",neighborhoodHighlightHos:2,...e})},O={render:e=>r.createElement(t,{...s,showLabelPropertiesOnHover:!0,...e})},T={render:e=>r.createElement(t,{...s,showLabelInspector:!1,...e})},I={render:e=>r.createElement(t,{...s,showLabelActions:!1,...e})},z={render:e=>r.createElement(t,{...s,showPointsOfInterest:!1,...e})},A={render:e=>r.createElement(t,{...s,showPointsOfInterestLabels:!1,...e})},v={render:e=>r.createElement(t,{...s,pointsOfInterestMax:50,...e})},H={render:e=>r.createElement(t,{...s,showToolbar:!1,showInfo:!1,showMenu:!1,showHistograms:!1,...e})},U={render:e=>r.createElement(t,{...s,showToolbar:!1,showInfo:!1,showMenu:!1,showHistograms:!0,showInspector:!0,showLabelInspector:!0,showLabelActions:!0,...e})},M={render:e=>r.createElement(t,{...s,togglePanel:"filters",...e})},N={render:e=>r.createElement(t,{...s,togglePanel:"exclusions",...e})},R={render:e=>r.createElement(t,{...s,togglePanel:"scene",...e})},$={render:e=>r.createElement(t,{...s,togglePanel:"labels",...e})},_={render:e=>r.createElement(t,{...s,togglePanel:"layout",...e})},B={render:e=>r.createElement(t,{...s,togglePanel:!1,...e})},F={render:e=>r.createElement(t,{...s,encodePointSize:"betweenness",pointSize:.2,...e})},W={render:e=>{const[a,n]=c.useState();return r.createElement(t,{...s,dataset:"6fbdc5fb9ca64f37ade8a7a5ccb337f0",...e,onClientAPIConnected:()=>{setTimeout(()=>{console.debug("Setting sizes 3s after client connected"),n(e.encodePointSize||["tag_wearamask",{encodingType:"size",graphType:"point",attribute:"tag_wearamask",mapping:{categorical:{fixed:{0:1,1:1,2:10,3:1,4:1},other:1}}}])},3e3)},encodePointSize:a,pointSize:.5})}},Y={render:e=>{const[a,n]=c.useState();return r.createElement(t,{...s,dataset:"6fbdc5fb9ca64f37ade8a7a5ccb337f0",...e,onClientAPIConnected:()=>{setTimeout(()=>{console.debug("Setting colors 3s after client connected"),n(e.encodePointColor||["degree","continuous",["#00f","#f00","yellow"]])},3e3)},encodePointColor:a})}},j={render:e=>r.createElement(t,{...s,precisionVsSpeed:.5,gravity:.5,scalingRatio:.5,edgeInfluence:.5,strongGravity:!0,dissuadeHubs:!0,linLog:!0,...e})},D={render:e=>r.createElement(t,{...s,lockedX:!0,...e})},J={render:e=>r.createElement(t,{...s,lockedY:!0,...e})},V={render:e=>r.createElement(t,{...s,lockedR:!0,...e})},X={render:()=>r.createElement(t,{...s,lockedR:!0,backgroundColor:"#f0f0f0",axes:[{r:40},{internal:!0,label:"my inner label",r:80},{r:120},{external:!0,label:"my outer label",r:160},{r:200},{r:220}]})},q={render:()=>r.createElement(t,{...s,lockedY:!0,backgroundColor:"#f0f0f0",axes:[{label:"bottom category",bounds:{min:"bot min bound",max:"bot max bound"},y:0,width:100},{label:"mid category bottom",bounds:{min:"mid min",max:"mid max"},y:20,width:200},{label:"mid category top",y:40},{label:"top category",bounds:{min:"top min",max:"top max"},y:60,width:100}]})},K={render:e=>{const[a,n]=c.useState(),[l,i]=c.useState(),[d,u]=c.useState(),[Z,o]=c.useState(["Start viz to begin..."]);return r.createElement(r.Fragment,null,r.createElement("button",{onClick:()=>{n(["point:community_infomap in (4, 5, 6)","point:degree > 1"]),u(["filters",!1]),o(g=>g.concat(["Added filters"]))}},"add 2 filters"),r.createElement("button",{onClick:()=>{i(["edge:_title = 1"]),u(["exclusions",!1]),o(g=>g.concat(["Added exclusions"]))}},"add 1 exclusion"),r.createElement(t,{...s,pruneOrphans:!0,...e,setTogglePanel:d,exclusions:l,filters:a}),r.createElement("pre",null,Z.join(`
`)))}},Q={render:e=>{const[n,l]=c.useState(["Start viz to begin..."]),[i,d]=c.useState(0),[u,Z]=c.useState();return c.useEffect(()=>{if(u){if(!i){l(o=>o.concat([`Click button to toggle ${2e3/1e3}s of clustering...`]));return}l(o=>o.concat([`Running ${2e3/1e3}s of ticks`]))}},[u,i]),c.useEffect(()=>{!u||!i||re(u).pipe(te(2e3)).subscribe(()=>l(o=>o.concat(["ticked"])),o=>l(g=>g.concat([`Error: ${o}`])),()=>l(o=>o.concat(["Completed"])))},[u,i]),r.createElement(r.Fragment,null,r.createElement("button",{onClick:()=>{d(i+1)}},"Run ",2e3/1e3,"s of ticks"),r.createElement(t,{...s,...e,play:0,onClientAPIConnected:o=>{console.debug("@Tick api connected",{g:o}),Z(o)}}),r.createElement("pre",null,n.join(`
`)))}};p.parameters={...p.parameters,docs:{...p.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry graphistryHost={hubDefaultGraphistryHost} {...args} dataset="Miserables" showSplashScreen={true} />
}`,...p.parameters?.docs?.source}}};m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:"{}",...m.parameters?.docs?.source}}};f.parameters={...f.parameters,docs:{...f.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} {...args} showSplashScreen={false} />
}`,...f.parameters?.docs?.source}}};S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  render: OnClientAPIConnectedRender
}`,...S.parameters?.docs?.source}}};b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [selection, setSelection] = useState(undefined);
    const onSelectionUpdate = (err, v) => {
      console.log('onSelectionUpdate', err, v);
      setSelection({
        v,
        err: (err || {}).message
      });
    };
    return <div>
        {\`Selection: \${JSON.stringify(selection)}\`}
        <Graphistry {...defaultSettings} {...args} onSelectionUpdate={onSelectionUpdate} />
      </div>;
  }
}`,...b.parameters?.docs?.source}}};h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [labels, setLabels] = useState(undefined);
    const onLabelsUpdate = (err, v) => {
      console.log('onLabelsUpdate', err, v);
      setLabels({
        v,
        err
      });
    };
    return <div>
        {\`Labels: \${JSON.stringify(labels)}\`}
        <Graphistry {...defaultSettings} {...args} onLabelsUpdate={onLabelsUpdate} />
      </div>;
  }
}`,...h.parameters?.docs?.source}}};y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: args => {
    const [numPlayComplete, setNumPlayComplete] = useState(0);
    const onPlayUpdate = () => {
      console.log('onLabelsUpdate');
      setNumPlayComplete(numPlayComplete + 1);
    };
    return <div>
        {\`Number of play completed: \${numPlayComplete}\`}
        <Graphistry {...defaultSettings} {...args} onPlayUpdate={onPlayUpdate} />
      </div>;
  }
}`,...y.parameters?.docs?.source}}};C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} {...args} play={0} />
}`,...C.parameters?.docs?.source}}};P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} {...args} play={1} />
}`,...P.parameters?.docs?.source}}};w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} {...args} containerStyle={{
    width: '100px',
    height: '100px',
    backgroundColor: 'red',
    border: '4px dotted blue'
  }} containerClassName="" iframeClassName="" iframeStyle={{
    width: '100%',
    height: '100%',
    border: 'none'
  }} />
}`,...w.parameters?.docs?.source}}};L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} backgroundColor="#f0f0f0" {...args} />
}`,...L.parameters?.docs?.source}}};E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} labelOpacity={0.5} labelColor="magenta" labelBackground="#ffffff" {...args} />
}`,...E.parameters?.docs?.source}}};k.parameters={...k.parameters,docs:{...k.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} pointSize={10} pointOpacity={0.5} {...args} />
}`,...k.parameters?.docs?.source}}};x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} edgeCurvature={0.5} edgeOpacity={0.5} showArrows={false} {...args} />
}`,...x.parameters?.docs?.source}}};G.parameters={...G.parameters,docs:{...G.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} neighborhoodHighlight={'incoming'} neighborhoodHighlightHos={2} {...args} />
}`,...G.parameters?.docs?.source}}};O.parameters={...O.parameters,docs:{...O.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showLabelPropertiesOnHover={true} {...args} />
}`,...O.parameters?.docs?.source}}};T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showLabelInspector={false} {...args} />
}`,...T.parameters?.docs?.source}}};I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showLabelActions={false} {...args} />
}`,...I.parameters?.docs?.source}}};z.parameters={...z.parameters,docs:{...z.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showPointsOfInterest={false} {...args} />
}`,...z.parameters?.docs?.source}}};A.parameters={...A.parameters,docs:{...A.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showPointsOfInterestLabels={false} {...args} />
}`,...A.parameters?.docs?.source}}};v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} pointsOfInterestMax={50} {...args} />
}`,...v.parameters?.docs?.source}}};H.parameters={...H.parameters,docs:{...H.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showToolbar={false} showInfo={false} showMenu={false} showHistograms={false} {...args} />
}`,...H.parameters?.docs?.source}}};U.parameters={...U.parameters,docs:{...U.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} showToolbar={false} showInfo={false} showMenu={false} showHistograms={true} showInspector={true} showLabelInspector={true} showLabelActions={true} {...args} />
}`,...U.parameters?.docs?.source}}};M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} togglePanel={'filters'} {...args} />
}`,...M.parameters?.docs?.source}}};N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} togglePanel={'exclusions'} {...args} />
}`,...N.parameters?.docs?.source}}};R.parameters={...R.parameters,docs:{...R.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} togglePanel={'scene'} {...args} />
}`,...R.parameters?.docs?.source}}};$.parameters={...$.parameters,docs:{...$.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} togglePanel={'labels'} {...args} />
}`,...$.parameters?.docs?.source}}};_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} togglePanel={'layout'} {...args} />
}`,..._.parameters?.docs?.source}}};B.parameters={...B.parameters,docs:{...B.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} togglePanel={false} {...args} />
}`,...B.parameters?.docs?.source}}};F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} encodePointSize={'betweenness'} pointSize={0.2} {...args} />
}`,...F.parameters?.docs?.source}}};W.parameters={...W.parameters,docs:{...W.parameters?.docs,source:{originalSource:`{
  render: args => {
    //Load sizes 3s after client connected (workaround timing bug)
    const [sizes, setSizes] = useState();
    return <Graphistry {...defaultSettings} dataset={'6fbdc5fb9ca64f37ade8a7a5ccb337f0'} {...args} onClientAPIConnected={() => {
      setTimeout(() => {
        console.debug('Setting sizes 3s after client connected');
        setSizes(args.encodePointSize || ['tag_wearamask', {
          encodingType: 'size',
          graphType: 'point',
          attribute: 'tag_wearamask',
          mapping: {
            categorical: {
              fixed: {
                0: 1,
                1: 1,
                2: 10,
                3: 1,
                4: 1
              },
              other: 1
            }
          }
        }]);
      }, 3000);
    }} encodePointSize={sizes} pointSize={0.5} />;
  }
}`,...W.parameters?.docs?.source}}};Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  render: args => {
    //Load colors 3s after client connected (workaround timing bug)
    const [colors, setColors] = useState();
    return <Graphistry {...defaultSettings} dataset={'6fbdc5fb9ca64f37ade8a7a5ccb337f0'} {...args} onClientAPIConnected={() => {
      setTimeout(() => {
        console.debug('Setting colors 3s after client connected');
        setColors(args.encodePointColor || ['degree', 'continuous', ['#00f', '#f00', 'yellow']]);
      }, 3000);
    }} encodePointColor={colors} />;
  }
}`,...Y.parameters?.docs?.source}}};j.parameters={...j.parameters,docs:{...j.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} precisionVsSpeed={0.5} gravity={0.5} scalingRatio={0.5} edgeInfluence={0.5} strongGravity={true} dissuadeHubs={true} linLog={true} {...args} />
}`,...j.parameters?.docs?.source}}};D.parameters={...D.parameters,docs:{...D.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} lockedX={true} {...args} />
}`,...D.parameters?.docs?.source}}};J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} lockedY={true} {...args} />
}`,...J.parameters?.docs?.source}}};V.parameters={...V.parameters,docs:{...V.parameters?.docs,source:{originalSource:`{
  render: args => <Graphistry {...defaultSettings} lockedR={true} {...args} />
}`,...V.parameters?.docs?.source}}};X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  render: () => <Graphistry {...defaultSettings} lockedR={true} backgroundColor="#f0f0f0" axes={[{
    r: 40
  }, {
    internal: true,
    label: 'my inner label',
    r: 80
  }, {
    r: 120
  }, {
    external: true,
    label: 'my outer label',
    r: 160
  }, {
    r: 200
  }, {
    r: 220
  }]} />
}`,...X.parameters?.docs?.source}}};q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  render: () => <Graphistry {...defaultSettings} lockedY={true} backgroundColor="#f0f0f0" axes={[{
    label: 'bottom category',
    bounds: {
      min: 'bot min bound',
      max: 'bot max bound'
    },
    y: 0,
    width: 100
  }, {
    label: 'mid category bottom',
    bounds: {
      min: 'mid min',
      max: 'mid max'
    },
    y: 20,
    width: 200
  }, {
    label: 'mid category top',
    //bounds: {min: 'mid top min', max: 'mid top max'},
    y: 40
    //width: 20
  }, {
    label: 'top category',
    bounds: {
      min: 'top min',
      max: 'top max'
    },
    y: 60,
    width: 100
  }]} />
}`,...q.parameters?.docs?.source}}};K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{
  render: args => {
    //Load filters 1s after client connected (workaround timing bug)
    const [filters, setFilters] = useState();
    const [exclusions, setExclusions] = useState();
    const [panel, setPanel] = useState();
    const [messages, setMessages] = useState(['Start viz to begin...']);
    return <>
      <button onClick={() => {
        setFilters(['point:community_infomap in (4, 5, 6)', 'point:degree > 1']);
        setPanel(['filters', false]);
        setMessages(arr => arr.concat([\`Added filters\`]));
      }}>add 2 filters</button>
      <button onClick={() => {
        setExclusions(['edge:_title = 1']);
        setPanel(['exclusions', false]);
        setMessages(arr => arr.concat([\`Added exclusions\`]));
      }}>add 1 exclusion</button>
        <Graphistry {...defaultSettings} pruneOrphans={true} {...args} setTogglePanel={panel} exclusions={exclusions} filters={filters} />
        <pre>{messages.join('\\n')}</pre>
      </>;
  }
}`,...K.parameters?.docs?.source}}};Q.parameters={...Q.parameters,docs:{...Q.parameters?.docs,source:{originalSource:`{
  render: args => {
    const milliseconds = 2000;
    const [messages, setMessages] = useState(['Start viz to begin...']);
    const [tickCount, setTickCount] = useState(0);
    const [g, setG] = useState();
    useEffect(() => {
      if (!g) {
        return;
      }
      if (!tickCount) {
        setMessages(arr => arr.concat([\`Click button to toggle \${milliseconds / 1000}s of clustering...\`]));
        return;
      }
      setMessages(arr => arr.concat([\`Running \${milliseconds / 1000}s of ticks\`]));
    }, [g, tickCount]);
    useEffect(() => {
      if (!g || !tickCount) {
        return;
      }
      of(g).pipe(tickClustering(milliseconds)
      //toggleClustering(tickCount % 2 == 1), //or as a toggle
      ).subscribe(() => setMessages(arr => arr.concat([\`ticked\`])), err => setMessages(arr => arr.concat([\`Error: \${err}\`])), () => setMessages(arr => arr.concat(['Completed'])));
    }, [g, tickCount]);
    return <>
      <button onClick={() => {
        setTickCount(tickCount + 1);
      }}>Run {milliseconds / 1000}s of ticks</button>    
      <Graphistry {...defaultSettings} {...args} play={0} onClientAPIConnected={g => {
        console.debug('@Tick api connected', {
          g
        });
        setG(g);
      }} />
      <pre>{messages.join('\\n')}</pre>
    </>;
  }
}`,...Q.parameters?.docs?.source}}};const ue=["PredefinedDataset","Empty","NoSplashScreen","OnClientAPIConnected","OnSelectionUpdate","OnLabelUpdate","OnPlayUpdate","NoClusteringOnLoad","OneSecondClusteringOnLoad","CustomContainerStyleAndSize","BackgroundColor","LabelStyle","PointStyle","EdgeStyle","NeighborhoodHighlightStyle","HoverPropertiesInsteadOfInspector","LabelsWithoutProperties","LabelsWithoutActions","LabelsOnlyOnHover","PointsOfInterestWithoutTextLabel","ManyPointsOfInterest","HideChrome","HideChromeButShowTools","TogglePanelFilters","TogglePanelExclusions","TogglePanelScene","TogglePanelLabels","TogglePanelLayout","TogglePanelNone","ScalePointSize","BindPointSizeCategorical","BindPointColorContinuous","LayoutSettings","LayoutLockedX","LayoutLockedY","LayoutLockedRadius","RadialAxisAndLayout","VerticalAxisAndLayout","Filters","Ticks"];export{L as BackgroundColor,Y as BindPointColorContinuous,W as BindPointSizeCategorical,w as CustomContainerStyleAndSize,x as EdgeStyle,m as Empty,K as Filters,H as HideChrome,U as HideChromeButShowTools,O as HoverPropertiesInsteadOfInspector,E as LabelStyle,z as LabelsOnlyOnHover,I as LabelsWithoutActions,T as LabelsWithoutProperties,V as LayoutLockedRadius,D as LayoutLockedX,J as LayoutLockedY,j as LayoutSettings,v as ManyPointsOfInterest,G as NeighborhoodHighlightStyle,C as NoClusteringOnLoad,f as NoSplashScreen,S as OnClientAPIConnected,h as OnLabelUpdate,y as OnPlayUpdate,b as OnSelectionUpdate,P as OneSecondClusteringOnLoad,k as PointStyle,A as PointsOfInterestWithoutTextLabel,p as PredefinedDataset,X as RadialAxisAndLayout,F as ScalePointSize,Q as Ticks,N as TogglePanelExclusions,M as TogglePanelFilters,$ as TogglePanelLabels,_ as TogglePanelLayout,B as TogglePanelNone,R as TogglePanelScene,q as VerticalAxisAndLayout,ue as __namedExportsOrder,de as default};
