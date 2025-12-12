const amqp = require('amqplib');

const URL = 'amqp://user:password@localhost:5672';

async function hacerPedido() {
    try {
        const connection = await amqp.connect(URL);
        const channel = await connection.createChannel();

        const colaPedidos = 'cola_pedidos';
        const colaRespuestas = 'cola_respuestas'; // <--- Nueva cola para escuchar a Elia

        await channel.assertQueue(colaPedidos, { durable: false });
        await channel.assertQueue(colaRespuestas, { durable: false });

        // 1. Matías se pone a escuchar PRIMERO para no perderse la respuesta
        console.log("🕒 [Matías] Esperando confirmación de Elia...");
        channel.consume(colaRespuestas, (msg) => {
            if (msg !== null) {
                const respuesta = JSON.parse(msg.content.toString());
                
                // Verificamos si es la respuesta a NUESTRO pedido
                console.log("\n=======================================");
                console.log("✅ ¡RESPUESTA RECIBIDA DE ELIA!");
                console.log(`   Mensaje: ${respuesta.texto}`);
                console.log(`   Pedido ID: ${respuesta.idOriginal}`);
                console.log("=======================================\n");
                
                channel.ack(msg);
                // Cerramos todo después de recibir la respuesta
                setTimeout(() => { connection.close(); process.exit(0); }, 1000);
            }
        });

        // 2. Generamos el pedido
        const miPedido = {
            id: Math.floor(Math.random() * 1000), // Un número de ticket aleatorio
            sabor: 'Yogurt Griego con Miel',
            urgente: true
        };

        // 3. Enviamos el pedido avisando dónde queremos la respuesta
        console.log(`📤 [Matías] Enviando pedido #${miPedido.id} a la cocina...`);
        
        channel.sendToQueue(colaPedidos, Buffer.from(JSON.stringify(miPedido)), {
            replyTo: colaRespuestas, // Le decimos a Elia: "Respóndeme aquí"
            correlationId: miPedido.id.toString() // "Este es mi número de ticket"
        });

    } catch (error) {
        console.error(error);
    }
}

hacerPedido();