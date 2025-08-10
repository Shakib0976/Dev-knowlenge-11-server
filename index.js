const express = require('express')
const cors = require('cors')
require('dotenv').config()

const admin = require("firebase-admin");

const decoded = Buffer.from(process.env.FIREBASE_SERVICE_KEY, 'base64').toString('utf-8');

const serviceAccount = JSON.parse(decoded)


const app = express()
const port = process.env.PORT || 3000
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

// middleWere

app.use(cors())
app.use(express.json())





const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@clustershakibwebcraft.lm1t8cs.mongodb.net/?retryWrites=true&w=majority&appName=ClusterShakibWebCraft`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});




admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});



const varifyFirebaseToken = async (req, res, next) => {

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: "Unauthorize access" });
    }

    const token = authHeader.split(' ')[1];


    try {
        const decoded = await admin.auth().verifyIdToken(token)
        console.log('decoded', decoded);

        req.decoded = decoded;
        next();
    }
    catch (error) {
        return res.status(401).send({ message: "Unauthorize access" })
    }



}




async function run() {
    try {
        // Connect the client to the server	(optional starting in v4.7)
        // await client.connect();


        const postCollections = client.db('DevTalks').collection('talks');
        const commentCollections = client.db('DevTalks').collection('comments');

        app.post('/allTask', varifyFirebaseToken, async (req, res) => {
            const newPost = req.body;
            const result = await postCollections.insertOne(newPost)
            res.send(result)
        })

        //  get all data

        app.get('/allTask', async (req, res) => {
            const newPost = req.body;
            const result = await postCollections.find(newPost).toArray();
            res.send(result)
        })

        // get specific data with id

        app.get('/allTask/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await postCollections.findOne(query);
            res.send(result)
        })


        // get all category data by category name
        app.get('/category/:category', async (req, res) => {
            const category = req.params.category;
            const query = { category }
            const result = await postCollections.find(query).toArray();
            res.send(result)
        })




        app.get('/allTask/email/:email', varifyFirebaseToken, async (req, res) => {


            const email = req.params.email;


            if (email !== req.decoded.email) {
                return res.status(403).send({ message: "forbidden access" })
            }


            const query = { email }
            const result = await postCollections.find(query).toArray();
            res.send(result)
        })




        // delete 
        app.delete('/allTask/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await postCollections.deleteOne(query);
            res.send(result);
        })


        // update data 
        app.put('/allTask/:id', async (req, res) => {
            const id = req.params.id;
            console.log(id);
            const updateTask = req.body;
            console.log(req.body);
            try {
                const result = await postCollections.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: updateTask }
                );

                return res.send(result);

            } catch (error) {
                console.error(error);
                res.status(500).json({ message: 'Server error during update' });
            }
        })



         app.put('/Task/new', async (req, res) => {
            const id = req.params.id;
            console.log(id);
            const updateTask = req.body;
            console.log(req.body);
            try {
                const result = await postCollections.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: updateTask }
                );

                return res.send(result);

            } catch (error) {
                console.error(error);
                res.status(500).json({ message: 'Server error during update' });
            }
        })


// add comment to

        app.put('/allTask/comment/:id', async (req, res) => {
            const id = req.params.id;
            const comment = req.body.comment; 

            if (!comment || !comment.text || !comment.email) {
                return res.status(400).json({ message: 'Invalid comment data' });
            }

            const newComment = {
                ...comment,
                timestamp: new Date(),
                commentID: new ObjectId(), 
            };

            try {
                const result = await postCollections.updateOne(
                    { _id: new ObjectId(id) },
                    { $push: { comments: newComment } }
                );

                res.send(result);
            } catch (error) {
                console.error(error);
                res.status(500).json({ message: 'Server error during comment update' });
            }
        });

        // post comment

        app.post('/comment', async (req, res) => {
            const comment = req.body;
            const result = await commentCollections.insertOne(comment);
            res.send(result)
        })

        // get all comments
        app.get('/comment', async (req, res) => {
            const comment = req.body;
            const result = await commentCollections.find(comment).toArray();
            res.send(result)
        })

        // get comments by article id 

        app.get('/comment/:articleID', async (req, res) => {
            const articleID = req.params.articleID;
            const query = { articleId: articleID }
            const result = await commentCollections.find(query).toArray();
            res.send(result);
        })


        // like filtering 

        app.patch('/like/:articleID', async (req, res) => {
            const id = req.params.articleID
            const email = req.body.email;
            const filter = { _id: new ObjectId(id) }
            const article = await postCollections.findOne(filter)
            const alreadyLiked = article?.likeBy.includes(email)
            console.log(
                'ekdom shurute like er obostha---> alreadyLiked: ',
                alreadyLiked
            )
            const updateDoc = alreadyLiked
                ? {
                    $pull: {

                        likeBy: email,
                    },
                }
                : {
                    $addToSet: {

                        likeBy: email,
                    },
                }

            await postCollections.updateOne(filter, updateDoc)

            console.log(
                'surute like er obosta alreadyLiked: ',
                !alreadyLiked
            )

            res.send({
                message: alreadyLiked ? 'Dislike Successful' : 'Like Successful',
                liked: !alreadyLiked,
            })
        })


        // latest task collections
        app.get('/article/latestArticle/letestDeadLine', async (req, res) => {
            try {
                const result = await postCollections
                    .find({ date: { $ne: "" } })
                    .sort({ date: 1 })
                    .limit(6)
                    .toArray();

                res.send(result);
            } catch (err) {
                console.error('The error is:', err);
            }
        });











        // Send a ping to confirm a successful connection
        // await client.db("admin").command({ ping: 1 });
        // console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {
        // Ensures that the client will close when you finish/error
        // await client.close();
    }
}
run().catch(console.dir);


app.get('/', (req, res) => {
    res.send('Hello World!')
})

app.listen(port, () => {
    console.log(`dev talks port is running ${port}`)
})