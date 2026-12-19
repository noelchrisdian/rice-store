import { ClipboardX } from "lucide-react";
import { FilterSection } from "./filter";
import { getOrders } from "../../../services/orders";
import {
	keepPreviousData,
	useQuery,
	useQueryClient
} from "@tanstack/react-query";
import { Navbar } from "../../../components/navbar/navbar";
import { OrderSection } from "./orders";
import { ListenOrderEvents } from "../../../utils/socket";
import { toast } from "sonner";
import { useDebounce } from "use-debounce";
import { useEffect } from "react";
import { useLoaderData, useSearchParams } from "react-router-dom";
import { useState } from "react";

const AdminOrders = () => {
	const [searchParams, setSearchParams] = useSearchParams();
	const [name, setName] = useState(searchParams.get("search") || "");
	const [value] = useDebounce(name, 500);
	const initial = useLoaderData();
	const queryClient = useQueryClient();
	const pageSize = Number(searchParams.get("limit") || 10);
	const currentPage = Number(searchParams.get("page") || 1);
	const currentRange = searchParams.get("range") || null;
	const currentStatus = searchParams.get("status") || null;

	const { data: orders } = useQuery({
		queryKey: [
			"orders",
			{
				limit: pageSize,
				page: currentPage,
				search: value,
				status: currentStatus,
				range: currentRange
			}
		],
		queryFn: async () => {
			const result = await getOrders({
				limit: pageSize,
				page: currentPage,
				search: value,
				status: currentStatus,
				range: currentRange
			})
			return result.data;
		},
		initialData: initial,
		placeholderData: keepPreviousData,
		refetchInterval: 2 * 60 * 1000
	})

	useEffect(() => {
		const url = searchParams.get("search") || "";

		if (url !== name) {
			setName(url);
		}

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [searchParams.get("search")])

	useEffect(() => {
		const params = new URLSearchParams(searchParams);

		if (value) {
			params.set("search", value);
		} else {
			params.delete("search");
		}

		params.set("page", "1");
		setSearchParams(params, { replace: true });

		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [value])

	useEffect(() => {
		const handler = (data) => {
			switch (data.type) {
				case "CANCELLED":
				case "PAID":
					queryClient.invalidateQueries({ queryKey: ["orders"] });
					break;
				case "CREATED":
					toast.success("Ada pesanan baru!");
					queryClient.invalidateQueries({ queryKey: ["orders"] });
					break;
				case "LATE_PAYMENT":
					toast.warning("Pembayaran masuk untuk pesanan yang sudah dibatalkan!");
					queryClient.invalidateQueries({ queryKey: ["orders"] });
					break;
				case "PAYMENT_REVERSED":
					toast.warning("Pembayaran pesanan dibatalkan oleh bank!");
					queryClient.invalidateQueries({ queryKey: ["orders"] });
			}
		}

		return ListenOrderEvents(handler);
	}, [queryClient])

	useEffect(() => {
		window.scrollTo(0, 0);
	}, [])

	return (
		<>
			<section className="hidden lg:block">
				<Navbar active={"orders"} position={"top"} />
			</section>
			<main className="bg-background font-sans text-foreground min-h-screen">
				<section className="pt-6 pb-28 px-6 lg:pt-20 lg:pb-10 lg:max-w-5xl lg:mx-auto">
					<FilterSection
						currentStatus={currentStatus}
						currentRange={currentRange}
						name={name}
						searchParams={searchParams}
						setName={setName}
						setSearchParams={setSearchParams}
					/>
					{orders?.orders?.length > 0 ? (
						<OrderSection
							limit={pageSize}
							orders={orders}
							page={currentPage}
							searchParams={searchParams}
							setSearchParams={setSearchParams}
						/>
					) : (
						<section className="absolute inset-0 flex items-center justify-center py-16">
							<div className="text-center px-6 max-w-md mx-auto">
								<div className="inline-flex items-center justify-center size-24 bg-muted rounded-full mb-6 lg:size-32">
									<ClipboardX className="size-12 text-muted-foreground lg:size-16" />
								</div>
								<h3 className="font-font-heading text-2xl font-bold text-primary mb-3 lg:text-3xl">
									Pesanan Tidak Ditemukan
								</h3>
							</div>
						</section>
					)}
				</section>
			</main>
			<section className="lg:hidden">
				<Navbar active={"orders"} position={"bottom"} />
			</section>
		</>
	)
}

export {
	AdminOrders
}