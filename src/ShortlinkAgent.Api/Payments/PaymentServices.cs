namespace ShortlinkAgent.Payments;

public static class PaymentServices
{
    /// <summary>The x402 gate and its facilitator. Start-up fails if the network is not a testnet.</summary>
    public static IServiceCollection AddX402Payments(this IServiceCollection services)
    {
        services.AddOptions<X402Options>()
            .BindConfiguration(X402Options.SectionName)
            .ValidateDataAnnotations()
            .Validate(options => options.IsTestnet, "X402:Network must be a testnet. This demo never asks for real money.")
            .ValidateOnStart();
        services.AddSingleton<IPaymentFacilitator, SimulatedFacilitator>();
        services.AddSingleton<PaymentGate>();
        return services;
    }
}
