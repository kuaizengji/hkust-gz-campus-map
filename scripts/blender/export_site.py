"""Bake the map's own landscape into the editable Blender project (optional).
Run against the local Vite development server from the repository root.
"""

from pathlib import Path
from sys import argv
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

origin = argv[1] if len(argv) > 1 else "http://127.0.0.1:5173"
if urlparse(origin).hostname not in ("localhost", "127.0.0.1", "::1"):
    raise ValueError("Start the local Vite server with npm run dev")
output = Path("build/blender/site.glb")
output.parent.mkdir(parents=True, exist_ok=True)
with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="chrome", headless=True)
    page = browser.new_page()
    page.route("**/export.html", lambda r: r.fulfill(content_type="text/html", body="<body></body>"))
    page.goto(origin.rstrip("/") + "/export.html")
    with page.expect_download(timeout=90000) as download:
        page.evaluate("""async () => {
          const { createCampusScene } = await import('/src/map/scene.ts')
          const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
          const model = createCampusScene(()=>{})
          await model.ready
          model.setScope('phase1')
          model.setLayers({ boundary:false, context:false, labels:false })
          model.setDetail(.2)
          const remove = [], signs = []
          model.scene.traverse(n => {
            if (n.name === 'sports-sign') signs.push(n)
            if (!n.visible || n.userData.carrier || n.isLight || n.isLine) remove.push(n)
          })
          for (const n of signs) model.scene.attach(n)
          for (const n of remove) n.removeFromParent()

          // Preserve the map's foliage palette when the importer doesn't
          // support the per-instance _COLOR_0 attribute. Share the meshes.
          const trees = new Map()
          model.scene.traverse(o => {
            if (!o.isInstancedMesh || !o.instanceColor) return
            const c = o.material.color.clone()
            for (let i = 0; i < o.count; i++) {
              o.getColorAt(i,c)
              const key = c.getHexString()
              if (!trees.has(key)) trees.set(key, { source:o, color:c.clone(), matrices:[] })
              const m = o.matrix.clone()
              o.getMatrixAt(i,m)
              trees.get(key).matrices.push(m.premultiply(o.matrixWorld))
            }
            o.visible = false
          })
          for (const {source,color,matrices} of trees.values()) {
            const mat = source.material.clone()
            mat.color.copy(color)
            const group = new source.constructor(source.geometry,mat,matrices.length)
            group.name = 'Canopy ' + color.getHexString()
            matrices.forEach((m,i)=>group.setMatrixAt(i,m))
            model.scene.add(group)
          }
          model.scene.name = '08 • Landscape'
          const buf = await new GLTFExporter().parseAsync(model.scene, {
            binary:true, onlyVisible:true, maxTextureSize:2048
          })
          const a=document.createElement('a')
          a.href=URL.createObjectURL(new Blob([buf],{type:'model/gltf-binary'}))
          a.download='site.glb'
          a.click()
        }""")
    download.value.save_as(output)
    browser.close()
print(output, output.stat().st_size, "bytes")
