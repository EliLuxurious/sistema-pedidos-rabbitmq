const amqp = require('amqplib');

// ⚠️ IP DE MATÍAS (Esto está perfecto)
const IP_DE_MATIAS = '10.133.162.240'; 

// 🔴 AQUÍ ESTABA EL ERROR. 
// ✅ CORRECCIÓN: Usa la variable IP_DE_MATIAS dentro de ${}
const URL = `amqp://user:password@${IP_DE_MATIAS}:5672`;

async function procesarPedidos() {
    try {
        console.log(`🔌 Conectando a ${IP_DE_MATIAS}...`);
        const connection = await amqp.connect(URL);
        const channel = await connection.createChannel();

        const colaPedidos = 'cola_pedidos';
        await channel.assertQueue(colaPedidos, { durable: false });

        // Esto hace que Elia solo acepte 1 trabajo a la vez
        channel.prefetch(1);

        console.log("👩‍🍳 [Elia] Lista en la cocina. Esperando comandas...");

        channel.consume(colaPedidos, (msg) => {
            const pedido = JSON.parse(msg.content.toString());
            
            console.log(`\n📥 [Elia] Nuevo pedido recibido: ${pedido.sabor} (ID: ${pedido.id})`);
            console.log("⚙️  Procesando... (tardará 3 segundos)");

            // Simulamos que tardamos 3 segundos
            setTimeout(() => {
                const respuesta = {
                    texto: "¡Yogurt terminado y empacado!",
                    idOriginal: pedido.id
                };

                // Enviamos la respuesta a la cola que Matías pidió
                channel.sendToQueue(
                    msg.properties.replyTo,
                    Buffer.from(JSON.stringify(respuesta)),
                    { correlationId: msg.properties.correlationId }
                );

                console.log("📤 [Elia] Confirmación enviada a Matías.");
                
                // Confirmamos el trabajo
                channel.ack(msg);
                
            }, 3000); 
        });

    } catch (error) {
        console.error("❌ Error de conexión:", error.message);
    }
}

procesarPedidos();