import { Frequency, GrpcAssertionBuilder, GrpcMonitor } from 'checkly/constructs'
import { backendServicesGroup } from './groups'

// The check that stays green while nobody can pay.
//
// This is the health check most teams already have on a payment service. It is here to be
// proven insufficient rather than to catch anything, so it asserts exactly what a
// Kubernetes readiness probe asserts: that the standard gRPC health service reports
// SERVING.
//
// With the paymentFailure flag at 100%, every charge throws while this still passes:
//
//   process              running
//   port 50051           open
//   gRPC health check    SERVING   <- what this asserts
//   readiness probe      would pass
//   charge()             throws on every call
//
// Payment is monitored rather than checkout deliberately. The failure originates here
// (src/payment/charge.js throws when the flag is set); checkout only propagates it. Both
// keep reporting healthy, but "the broken service says it is fine" is the sharper claim.
//
// This is not a quirk of the demo. src/payment/index.js registers the health service with
// servingStatus.SERVING at startup and nothing ever sets NOT_SERVING, which is how most
// services ship. A health check answers whether the process is alive. That was never the
// question. The question is whether a customer can pay.
//
// Watch this next to Checkout - Full purchase journey. Green beside red is the argument.
new GrpcMonitor('payment-service-health', {
  name: 'Payment - gRPC health',
  // The group supplies the private location and alert channel. Tags are set here
  // because they do not cascade from a group to its members.
  group: backendServicesGroup,
  frequency: Frequency.EVERY_1M,
  tags: ['revenue-critical', 'tier-1'],
  request: {
    url: 'payment',
    port: 50051,
    grpcConfig: {
      mode: 'HEALTH',
      // The demo serves plaintext gRPC (createInsecure in src/payment/index.js).
      tls: false,
    },
    assertions: [GrpcAssertionBuilder.healthCheckStatus().equals('SERVING')],
  },
})
