const express = require('express');
const path = require('path');
const app = express();
const port = process.env.PORT || 4500; // Render sets PORT

// Render sits in front of the app as a proxy: read the visitor's address from the
// forwarded headers, not the proxy's own address (see the vote check in Routs/Projects.js).
app.set('trust proxy', true);

app.use(express.static(path.join(__dirname,'Public')));
app.use('/Uploads', express.static(path.join(__dirname, 'Uploads')));
app.use(express.json());

//Routers
const Projects = require('./Routs/Projects');
app.use('/projects',Projects);
app.get('/',(req,res)=>{res.sendFile(__dirname+'/Public/Projects.html')});

// Errors (like an image over 2 MB): answer with a short message, never a stack trace.
app.use((err,req,res,next)=>{
    const tooBig = err.code === 'LIMIT_FILE_SIZE';
    res.status(tooBig ? 413 : 500).json({message: tooBig ? 'Image must be 2 MB or smaller' : 'Something went wrong'});
});

//Start
app.listen(port,()=>{console.log(`http://localhost:${port}`)});
