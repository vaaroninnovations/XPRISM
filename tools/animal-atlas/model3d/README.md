# 3D models in the animal atlas

`model3d.src.js` is the viewer; it is bundled with three.js 0.187.0 into `static/assets/js/vendor/model3d.min.js`:

    npm install three@0.187.0 esbuild @gltf-transform/cli
    npx esbuild ./model3d.src.js --bundle --minify --format=iife --target=es2019 --legal-comments=eof --outfile=<XPRISM>/static/assets/js/vendor/model3d.min.js

Models are compressed before they are served (the frog: 4.8 MB to 1.3 MB; its morph targets and the "At rest" idle clip are kept):

    npx gltf-transform meshopt Frog.glb <XPRISM>/static/assets/models/frog.glb

An animal gets a model with `model=dict(src=..., yaw0=0, dir=1)` in gen_atlas.py; yaw0/dir line its 0° up with the front photograph.
