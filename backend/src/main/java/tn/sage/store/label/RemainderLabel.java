package tn.sage.store.label;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;

@Entity
@Table(name = "remainder_labels", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"stock_item_id"})
})
@Getter @Setter
@NoArgsConstructor @AllArgsConstructor @Builder
public class RemainderLabel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name="stock_item_id", nullable=false, unique=true)
    private Long stockItemId;

    @Lob
    @Column(name="pdf_bytes", nullable=false)
    private byte[] pdfBytes;

    @Column(name="created_at", nullable=false)
    private Instant createdAt;
}
