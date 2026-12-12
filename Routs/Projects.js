const express = require('express');
const router = express.Router();
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
let nextID = 1;
let Projects = [];
// Names and descriptions are shown with innerHTML, so drop < and > to keep visitors from injecting HTML.
const clean = text => text === undefined ? undefined : String(text).replace(/[<>]/g, '').slice(0, 300);

if(!fs.existsSync('Uploads')){
    fs.mkdirSync('Uploads');
};

// Picture types visitors may upload, and the file ending each one is saved with.
// The ending lets the browser show the picture. SVG is left out on purpose:
// an uploaded SVG can carry a script that would run on this site when opened.
const IMAGE_TYPES = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/gif': '.gif',
    'image/webp': '.webp',
    'image/avif': '.avif'
};

const storage = multer.diskStorage({
    destination:(req,file,cb)=>{
        cb(null,'Uploads/');
    },
    filename:(req,file,cb)=>{
        cb(null, crypto.randomBytes(16).toString('hex') + IMAGE_TYPES[file.mimetype]);
    }
});

// Public demo: accept only images up to 2 MB.
const upload = multer({
    storage:storage,
    limits:{ fileSize: 2 * 1024 * 1024 },
    fileFilter:(req,file,cb)=> cb(null, Object.hasOwn(IMAGE_TYPES, file.mimetype))
});
//פה זה השליפה של כל פרויקטים אבל הוא שונה מהרגיל 
//רציתי להראות כאן את התצוגת ממוצע של הכוכבים אז הכנסתי את זה 
//לGET
//בשביל להראות אם כמה אנשים מצביעים 3 כוכבים וכמה 5 זה יתן ממומצע של 4 למשל 
//כן השתמשתי בCHATGPT כי לא ידעתי את הנוסחאות המתאימה לזה 
router.get('/',(req,res)=>{
    let result = Projects.filter(Boolean).map(project => {
        let average = project.rating && project.rating.length 
        ? project.rating.reduce((a,b)=>a+b,0)/project.rating.length : 0;
        return {
            ...project, average: Math.round(average * 10) / 10
        }
    })
    res.json(result)
});
router.post('/',upload.single('myProject'),(req,res)=>{
    let id = nextID++;
    let name = clean(req.body.name);
    let description = clean(req.body.description);
     if (name=="" || description=="") {
        return res.status(400).json({message: "Name and description are required"});
    }
    let filename = req.file ? req.file.filename:null;
    let rating = 0;
    let obj = {id,name,description,filename,rating: [],voters: [] };
    Projects[id]=obj;
    res.json({message:"added",project : obj})
});
router.delete('/:id',(req,res)=>{
    let id = Number(req.params.id);
    if(isNaN(id)){
        return res.json({message : "Not a Number !"})
    }
    let project = Projects[id];
    if(!project){
        return res.status(400).json({message:" not exist "});
    }
    Projects[id]=null;
    if(project.filename){
        if(fs.existsSync(path.join('Uploads',project.filename))){
            fs.unlinkSync(path.join('Uploads',project.filename));
        }
    }
    res.status(200).json({message : "deleted "});
})

router.get('/:id',(req,res)=>{
    let id = Number(req.params.id);
    if(isNaN(id)){
        return res.json({message : "Not a Number !"})
    }
    let project = Projects[id];
    if(!project){
        return res.status(400).json({message : "not exist"});
    }
    res.status(200).json(project);
});

router.patch('/:id',upload.single('myProject'),(req,res)=>{
    
    let id = Number(req.params.id);
    if(isNaN(id)){
        return res.json({message : "Not a Number !"})
    }

    let project = Projects[id];
    if(!project){
        return res.status(400).json({message :"Not exist !"});
    };
    
    let OldFileName = project.filename;
    let NewFileName = req.file ? req.file.filename : null ;
    if(OldFileName && NewFileName && NewFileName !== OldFileName){
        if(fs.existsSync(path.join('Uploads',OldFileName))){
            fs.unlinkSync(path.join('Uploads',OldFileName));
        }
        project.filename = NewFileName;
    }
    let name = clean(req.body.name);
    let description = clean(req.body.description);
    if(name) project.name = name;
    if(description) project.description = description;

    if(req.body.rating) {
        if(!project.rating) project.rating = [];
        // One vote per visitor. On Render, Cloudflare sits in front of the app and sets
        // CF-Connecting-IP to the visitor's real address, which a visitor can't fake.
        // Without Cloudflare (running locally) use the address Express sees.
        let userIp = req.get('cf-connecting-ip') || req.ip;
        if(project.voters.includes(userIp)){
            return res.status(400).json({message : "you already vote :-)"})
        }
         project.voters.push(userIp);
         project.rating.push(Number(req.body.rating)); 
    }


    res.json({message : " Updated "})
});



// Data lives in memory, so it resets whenever the server restarts (on Render's free plan, after it sleeps).
// Start with a few sample projects so visitors don't land on an empty page.
const samples = [
    { name: 'EscapeRoom IoT Lock', description: 'Electronic escape room lock on ESP8266, controlled over Wi-Fi.', image: 'escape-room.svg', rating: [5, 4, 5] },
    { name: '3 Worlds Journey', description: '2D browser game built from scratch with a tile map, collisions and enemies.', image: 'game.svg', rating: [5, 5, 4] },
    { name: 'Smart Recycler', description: 'Robot arm with a camera that sorts waste, controlled from a phone app.', image: 'recycler.svg', rating: [5, 4] },
];
for (const sample of samples) {
    fs.copyFileSync(path.join(__dirname, '..', 'samples', sample.image), path.join('Uploads', sample.image));
    const id = nextID++;
    Projects[id] = { id, name: sample.name, description: sample.description, filename: sample.image, rating: sample.rating, voters: [] };
}

module.exports = router;
